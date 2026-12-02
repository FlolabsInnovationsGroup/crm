import { Injectable, Logger } from '@nestjs/common';

import { mkdtemp, open, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { type CampaignAudienceDetailsDTO } from 'src/modules/campaign/dtos/campaign-audience-details.dto';
import { type CampaignAudienceViewDTO } from 'src/modules/campaign/dtos/campaign-audience-view.dto';
import { type CreateCampaignAudienceFromCsvInput } from 'src/modules/campaign/dtos/create-campaign-audience-from-csv.input';
import { type CreateCampaignAudienceFromViewInput } from 'src/modules/campaign/dtos/create-campaign-audience-from-view.input';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import {
  CampaignAudiencePeopleService,
  type CampaignAudiencePersonPage,
  type CampaignAudiencePersonQuery,
} from 'src/modules/campaign/services/campaign-audience-people.service';
import { CampaignAudienceStoreService } from 'src/modules/campaign/services/campaign-audience-store.service';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { ListmonkImportService } from 'src/modules/campaign/services/listmonk-import.service';
import { type CampaignAudienceMapping } from 'src/modules/campaign/types/campaign-audience-mapping.type';
import { type CampaignAudienceSync } from 'src/modules/campaign/types/campaign-audience-sync.type';
import { type ListmonkListBody } from 'src/modules/campaign/types/listmonk-import.type';
import {
  type ListmonkList,
  type ListmonkPage,
} from 'src/modules/campaign/types/listmonk.type';
import {
  CAMPAIGN_AUDIENCE_CSV_HEADER,
  formatCampaignAudienceCsvLine,
} from 'src/modules/campaign/utils/format-campaign-audience-csv-line.util';
import { parseCampaignAudienceCsv } from 'src/modules/campaign/utils/parse-campaign-audience-csv.util';
import { isFlolabsMailWorkspace } from 'src/modules/sending-domain/utils/is-flolabs-mail-workspace.util';

const ACTIVE_SYNC_STATUSES: CampaignAudienceSync['status'][] = [
  'queued',
  'collecting',
  'importing',
];

// Mutations create the Listmonk list and return; the list fills in the
// background and the page polls getCampaignAudiences for its progress.
@Injectable()
export class CampaignAudienceService {
  private readonly logger = new Logger(CampaignAudienceService.name);

  // Per process: lost on restart, when Refresh fills a CRM audience again.
  private readonly syncs = new Map<number, CampaignAudienceSync>();

  constructor(
    private readonly listmonkClientService: ListmonkClientService,
    private readonly listmonkImportService: ListmonkImportService,
    private readonly campaignAudienceStoreService: CampaignAudienceStoreService,
    private readonly campaignAudiencePeopleService: CampaignAudiencePeopleService,
  ) {}

  async listAudiences(
    workspaceId: string,
  ): Promise<CampaignAudienceDetailsDTO[]> {
    if (!this.isAvailable(workspaceId)) {
      return [];
    }

    const [lists, mappings] = await Promise.all([
      this.listmonkClientService.request<ListmonkPage<ListmonkList>>({
        method: 'GET',
        path: '/api/lists?per_page=all&order_by=name&order=asc&status=active',
      }),
      this.campaignAudienceStoreService.listMappings(workspaceId),
    ]);

    return lists.results.map((list) =>
      this.toDetails(
        list,
        mappings.find((mapping) => mapping.listId === list.id) ?? null,
      ),
    );
  }

  async listPeopleViews(
    authContext: UserWorkspaceAuthContext,
  ): Promise<CampaignAudienceViewDTO[]> {
    if (!this.isAvailable(authContext.workspace.id)) {
      return [];
    }

    return this.campaignAudiencePeopleService.listPeopleViews(authContext);
  }

  async createFromView({
    authContext,
    input,
  }: {
    authContext: UserWorkspaceAuthContext;
    input: CreateCampaignAudienceFromViewInput;
  }): Promise<CampaignAudienceDetailsDTO> {
    const workspaceId = authContext.workspace.id;

    this.assertAvailable(workspaceId);
    await this.campaignAudienceStoreService.assertWritable(workspaceId);

    const name = this.validateName(input.name);
    const query = await this.resolveViewOrThrow(authContext, input.viewId);

    await this.listmonkImportService.assertNoOutsideImport();

    const list = await this.createList(name);
    const mapping: CampaignAudienceMapping = {
      listId: list.id,
      source: 'crmView',
      viewId: input.viewId,
      viewName: query.viewName,
      createdAt: new Date().toISOString(),
      lastSyncedAt: null,
    };

    await this.campaignAudienceStoreService.saveMapping(workspaceId, mapping);
    this.startSync({
      workspaceId,
      listId: list.id,
      viewName: query.viewName,
      writeMembers: (filePath) =>
        this.writeMembers({
          listId: list.id,
          filePath,
          pages: this.campaignAudiencePeopleService.readPeople(query),
        }),
    });

    return this.toDetails(list, mapping);
  }

  async createFromCsv({
    workspaceId,
    input,
  }: {
    workspaceId: string;
    input: CreateCampaignAudienceFromCsvInput;
  }): Promise<CampaignAudienceDetailsDTO> {
    this.assertAvailable(workspaceId);
    await this.campaignAudienceStoreService.assertWritable(workspaceId);

    const name = this.validateName(input.name);
    const parsedCsv = parseCampaignAudienceCsv(input.csv ?? '');

    if (!parsedCsv.isValid) {
      throw this.buildCsvError(parsedCsv.error);
    }

    if (parsedCsv.members.length === 0) {
      throw new UserInputError('No valid email in the file', {
        userFriendlyMessage: msg`The file has no valid email address.`,
      });
    }

    await this.listmonkImportService.assertNoOutsideImport();

    const list = await this.createList(name);
    const mapping: CampaignAudienceMapping = {
      listId: list.id,
      source: 'csv',
      viewId: null,
      viewName: null,
      createdAt: new Date().toISOString(),
      lastSyncedAt: null,
    };
    const skippedRowCount =
      parsedCsv.invalidRowCount + parsedCsv.duplicateCount;

    await this.campaignAudienceStoreService.saveMapping(workspaceId, mapping);
    this.startSync({
      workspaceId,
      listId: list.id,
      writeMembers: async (filePath) => {
        await this.writeMembers({
          listId: list.id,
          filePath,
          pages: [{ members: parsedCsv.members, totalCount: 0 }],
        });
        this.updateSync(list.id, {
          matchedCount: parsedCsv.rowCount,
          skippedCount: skippedRowCount,
        });
      },
    });

    return this.toDetails(list, mapping);
  }

  // Adds people who now match the view; never removes anyone or changes a subscription.
  async refreshFromView({
    authContext,
    listId,
  }: {
    authContext: UserWorkspaceAuthContext;
    listId: number;
  }): Promise<CampaignAudienceDetailsDTO> {
    const workspaceId = authContext.workspace.id;

    this.assertAvailable(workspaceId);
    await this.campaignAudienceStoreService.assertWritable(workspaceId);

    const mapping = await this.campaignAudienceStoreService.getMapping(
      workspaceId,
      listId,
    );

    if (
      !isDefined(mapping) ||
      mapping.source !== 'crmView' ||
      !isNonEmptyString(mapping.viewId)
    ) {
      throw new UserInputError('Audience is not made from a CRM view', {
        userFriendlyMessage: msg`Only audiences made from a CRM view can be refreshed.`,
      });
    }

    if (this.isSyncActive(listId)) {
      throw new UserInputError('Audience is already updating', {
        userFriendlyMessage: msg`This audience is already updating.`,
      });
    }

    const query = await this.resolveViewOrThrow(authContext, mapping.viewId);

    await this.listmonkImportService.assertNoOutsideImport();

    const list = await this.listmonkClientService.request<ListmonkList | null>({
      method: 'GET',
      path: `/api/lists/${listId}`,
      ignoredErrorStatuses: [404],
    });

    if (!isDefined(list)) {
      throw new UserInputError('Audience list not found', {
        userFriendlyMessage: msg`This audience no longer exists on the campaign server.`,
      });
    }

    this.startSync({
      workspaceId,
      listId,
      viewName: query.viewName,
      writeMembers: (filePath) =>
        this.writeMembers({
          listId,
          filePath,
          pages: this.campaignAudiencePeopleService.readPeople(query),
        }),
    });

    return this.toDetails(list, { ...mapping, viewName: query.viewName });
  }

  private startSync({
    workspaceId,
    listId,
    viewName,
    writeMembers,
  }: {
    workspaceId: string;
    listId: number;
    viewName?: string;
    writeMembers: (filePath: string) => Promise<void>;
  }): void {
    this.syncs.set(listId, {
      status: 'queued',
      errorCode: null,
      errorDetail: null,
      matchedCount: 0,
      queuedCount: 0,
      skippedCount: 0,
      importedCount: 0,
      updatedAt: new Date().toISOString(),
    });

    this.listmonkImportService
      .enqueue(async () => {
        const directory = await mkdtemp(join(tmpdir(), 'crm-audience-'));
        const filePath = join(directory, 'audience.csv');

        try {
          this.updateSync(listId, { status: 'collecting' });
          await writeMembers(filePath);

          if (this.syncs.get(listId)?.queuedCount === 0) {
            throw new CampaignAudienceSyncException('noValidEmails');
          }

          this.updateSync(listId, { status: 'importing' });

          const result = await this.listmonkImportService.importFile({
            listId,
            filePath,
            onProgress: (status) =>
              this.updateSync(listId, { importedCount: status.imported }),
          });

          await this.campaignAudienceStoreService.markSynced({
            workspaceId,
            listId,
            viewName,
            syncedAt: new Date().toISOString(),
          });
          this.updateSync(listId, {
            status: 'finished',
            importedCount: result.imported,
          });
        } finally {
          await rm(directory, { recursive: true, force: true });
        }
      })
      .catch((error: unknown) => {
        const isKnown = error instanceof CampaignAudienceSyncException;

        this.logger.warn(
          `Audience ${listId} not filled: ${error instanceof Error ? error.message : String(error)}`,
        );
        this.updateSync(listId, {
          status: 'failed',
          errorCode: isKnown ? error.code : 'unexpected',
          errorDetail: isKnown
            ? error.detail
            : error instanceof Error
              ? error.message
              : null,
        });
      });
  }

  // Writes the import file page by page, so only the seen addresses stay in memory.
  private async writeMembers({
    listId,
    filePath,
    pages,
  }: {
    listId: number;
    filePath: string;
    pages:
      | AsyncIterable<CampaignAudiencePersonPage>
      | CampaignAudiencePersonPage[];
  }): Promise<void> {
    const file = await open(filePath, 'w');
    const seenEmails = new Set<string>();
    let matchedCount = 0;

    try {
      await file.write(CAMPAIGN_AUDIENCE_CSV_HEADER);

      for await (const page of pages) {
        let chunk = '';

        for (const member of page.members) {
          if (!isDefined(member) || seenEmails.has(member.email)) {
            continue;
          }

          seenEmails.add(member.email);
          chunk += formatCampaignAudienceCsvLine(member);
        }

        await file.write(chunk);
        matchedCount += page.members.length;
        this.updateSync(listId, {
          matchedCount,
          queuedCount: seenEmails.size,
          skippedCount: matchedCount - seenEmails.size,
        });
      }
    } finally {
      await file.close();
    }
  }

  private updateSync(
    listId: number,
    changes: Partial<CampaignAudienceSync>,
  ): void {
    const sync = this.syncs.get(listId);

    if (isDefined(sync)) {
      this.syncs.set(listId, {
        ...sync,
        ...changes,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  private isSyncActive(listId: number): boolean {
    const status = this.syncs.get(listId)?.status;

    return isDefined(status) && ACTIVE_SYNC_STATUSES.includes(status);
  }

  private async resolveViewOrThrow(
    authContext: UserWorkspaceAuthContext,
    viewId: string,
  ): Promise<CampaignAudiencePersonQuery> {
    try {
      return await this.campaignAudiencePeopleService.resolveView({
        authContext,
        viewId,
      });
    } catch (error) {
      if (error instanceof CampaignAudienceSyncException) {
        throw new UserInputError('People view unavailable', {
          userFriendlyMessage: msg`This People view no longer exists or is not shared with you. Pick another one.`,
        });
      }

      throw error;
    }
  }

  private async createList(name: string): Promise<ListmonkList> {
    const { results: lists } = await this.listmonkClientService.request<
      ListmonkPage<ListmonkList>
    >({ method: 'GET', path: '/api/lists?per_page=all' });

    if (lists.some((list) => list.name.toLowerCase() === name.toLowerCase())) {
      throw new UserInputError('Audience name already used', {
        userFriendlyMessage: msg`An audience named "${name}" already exists. Pick another name.`,
      });
    }

    const body: ListmonkListBody = {
      name,
      type: 'private',
      optin: 'single',
      tags: [],
    };

    return this.listmonkClientService.request<ListmonkList>({
      method: 'POST',
      path: '/api/lists',
      body,
    });
  }

  private validateName(name: string | undefined): string {
    const trimmedName = (name ?? '').trim();

    if (
      !isNonEmptyString(trimmedName) ||
      trimmedName.length > CAMPAIGN_AUDIENCE_LIMITS.nameMaxLength
    ) {
      throw new UserInputError('Invalid audience name', {
        userFriendlyMessage: msg`Give the audience a name of up to 200 characters.`,
      });
    }

    return trimmedName;
  }

  private buildCsvError(
    error: Extract<
      ReturnType<typeof parseCampaignAudienceCsv>,
      { isValid: false }
    >['error'],
  ): UserInputError {
    switch (error) {
      case 'tooLarge':
        return new UserInputError('CSV too large', {
          userFriendlyMessage: msg`The file is larger than 10 MB.`,
        });
      case 'tooManyRows':
        return new UserInputError('CSV has too many rows', {
          userFriendlyMessage: msg`The file has more than 50,000 rows.`,
        });
      case 'missingEmailColumn':
        return new UserInputError('CSV has no email column', {
          userFriendlyMessage: msg`The file needs an "email" column in its first row.`,
        });
      case 'empty':
        return new UserInputError('CSV is empty', {
          userFriendlyMessage: msg`The file has no rows.`,
        });
    }
  }

  private toDetails(
    list: ListmonkList,
    mapping: CampaignAudienceMapping | null,
  ): CampaignAudienceDetailsDTO {
    return {
      id: list.id,
      name: list.name,
      subscriberCount: list.subscriber_count ?? 0,
      source: mapping?.source ?? 'listmonk',
      viewId: mapping?.viewId ?? null,
      viewName: mapping?.viewName ?? null,
      lastSyncedAt: mapping?.lastSyncedAt ?? null,
      sync: this.syncs.get(list.id) ?? null,
    };
  }

  private isAvailable(workspaceId: string): boolean {
    return (
      isFlolabsMailWorkspace(workspaceId) &&
      this.listmonkClientService.isConfigured()
    );
  }

  private assertAvailable(workspaceId: string): void {
    if (!this.isAvailable(workspaceId)) {
      throw new UserInputError('Campaigns are not set up', {
        userFriendlyMessage: msg`Campaigns are not set up on this server.`,
      });
    }
  }
}
