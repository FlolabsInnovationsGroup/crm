import { Injectable, Logger } from '@nestjs/common';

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
  type CampaignAudiencePeopleReader,
  type CampaignAudiencePersonPage,
  type CampaignAudiencePersonQuery,
} from 'src/modules/campaign/services/campaign-audience-people.service';
import { CampaignAudienceStoreService } from 'src/modules/campaign/services/campaign-audience-store.service';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { ListmonkImportService } from 'src/modules/campaign/services/listmonk-import.service';
import { ListmonkOptOutService } from 'src/modules/campaign/services/listmonk-opt-out.service';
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

type SyncTarget = {
  workspaceId: string;
  list: ListmonkList;
  mapping: CampaignAudienceMapping;
  // Only a list this fill created is removed again when the fill fails empty.
  isNewList: boolean;
  pages:
    | AsyncIterable<CampaignAudiencePersonPage>
    | CampaignAudiencePersonPage[];
  // The CSV path counts its own invalid and duplicate rows while parsing.
  csvCounts?: { matchedCount: number; skippedCount: number };
};

// Mutations check what they can, create the Listmonk list and return; the
// list fills in the background and the page polls getCampaignAudiences.
@Injectable()
export class CampaignAudienceService {
  private readonly logger = new Logger(CampaignAudienceService.name);

  // Per process: lost on restart, when Refresh fills a CRM audience again.
  private readonly syncs = new Map<number, CampaignAudienceSync>();

  private readonly removedAudiences = new Map<
    number,
    { audience: CampaignAudienceDetailsDTO; removedAt: number }
  >();

  // Lowercased names between the duplicate check and the list's creation.
  private readonly namesBeingCreated = new Set<string>();

  constructor(
    private readonly listmonkClientService: ListmonkClientService,
    private readonly listmonkImportService: ListmonkImportService,
    private readonly listmonkOptOutService: ListmonkOptOutService,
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

    return [
      ...lists.results.map((list) =>
        this.toDetails(
          list,
          mappings.find((mapping) => mapping.listId === list.id) ?? null,
        ),
      ),
      ...this.listRecentlyRemovedAudiences(),
    ];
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

    return this.withReservedName(name, async () => {
      await this.assertNameIsFree(name);

      const query = await this.resolveViewOrThrow(authContext, input.viewId);
      const reader = await this.openPeopleOrThrow(query);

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
        list,
        mapping,
        isNewList: true,
        pages: reader.pages,
      });

      return this.toDetails(list, mapping);
    });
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

    return this.withReservedName(name, async () => {
      await this.assertNameIsFree(name);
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

      await this.campaignAudienceStoreService.saveMapping(workspaceId, mapping);
      this.startSync({
        workspaceId,
        list,
        mapping,
        isNewList: true,
        pages: [{ members: parsedCsv.members }],
        csvCounts: {
          matchedCount: parsedCsv.rowCount,
          skippedCount: parsedCsv.invalidRowCount + parsedCsv.duplicateCount,
        },
      });

      return this.toDetails(list, mapping);
    });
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
    const reader = await this.openPeopleOrThrow(query);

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

    const refreshedMapping = { ...mapping, viewName: query.viewName };

    this.startSync({
      workspaceId,
      list,
      mapping: refreshedMapping,
      isNewList: false,
      pages: reader.pages,
    });

    return this.toDetails(list, refreshedMapping);
  }

  // A campaign sent to a list still filling would reach only part of it.
  assertAudiencesReady(listIds: number[]): void {
    if (listIds.some((listId) => this.isSyncActive(listId))) {
      throw new UserInputError('Audience still filling', {
        userFriendlyMessage: msg`An audience is still being filled. Pick it once it has finished.`,
      });
    }
  }

  private startSync(target: SyncTarget): void {
    const { list } = target;

    this.syncs.set(list.id, {
      status: 'queued',
      errorCode: null,
      errorDetail: null,
      matchedCount: 0,
      queuedCount: 0,
      skippedCount: 0,
      optedOutCount: 0,
      importedCount: 0,
      listRemoved: false,
      fileSent: false,
      updatedAt: new Date().toISOString(),
    });

    // Failures are handled inside the queued task, so the next import waits for the cleanup.
    this.listmonkImportService
      .enqueue(async () => {
        try {
          await this.fillList(target);
        } catch (error) {
          await this.handleFailedFill(target, error);
        }
      })
      .catch((error: unknown) =>
        this.logger.error(
          `Audience ${list.id} fill crashed: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
  }

  private async fillList({
    workspaceId,
    list,
    mapping,
    pages,
    csvCounts,
  }: SyncTarget): Promise<void> {
    this.updateSync(list.id, { status: 'collecting' });

    const optedOutEmails =
      await this.listmonkOptOutService.listOptedOutEmails();
    const file = await this.buildImportFile({
      listId: list.id,
      pages,
      optedOutEmails,
    });

    if (isDefined(csvCounts)) {
      this.updateSync(list.id, csvCounts);
    }

    const sync = this.syncs.get(list.id);

    if (sync?.queuedCount === 0) {
      throw new CampaignAudienceSyncException(
        sync.optedOutCount > 0 ? 'everyoneOptedOut' : 'noValidEmails',
      );
    }

    this.updateSync(list.id, { status: 'importing' });

    const { importedCount } = await this.listmonkImportService.importFile({
      listId: list.id,
      file,
      onUpload: () => this.updateSync(list.id, { fileSent: true }),
      onProgress: (progress) =>
        this.updateSync(list.id, { importedCount: progress }),
    });

    await this.campaignAudienceStoreService.markSynced({
      workspaceId,
      listId: list.id,
      viewName: mapping.viewName ?? undefined,
      syncedAt: new Date().toISOString(),
    });
    this.updateSync(list.id, { status: 'finished', importedCount });
  }

  private async handleFailedFill(
    { workspaceId, list, mapping, isNewList }: SyncTarget,
    error: unknown,
  ): Promise<void> {
    const isKnown = error instanceof CampaignAudienceSyncException;

    this.logger.warn(
      `Audience ${list.id} not filled: ${error instanceof Error ? error.message : String(error)}${isKnown && isDefined(error.detail) ? ` (${error.detail})` : ''}`,
    );

    // Once the file was sent, Listmonk may be adding people even if we saw a
    // failure, and its subscriber_count can lag, so the list is kept.
    const fileSent = this.syncs.get(list.id)?.fileSent === true;
    const listRemoved =
      isNewList &&
      !fileSent &&
      (await this.removeUnfilledList(workspaceId, list.id));

    this.updateSync(list.id, {
      status: 'failed',
      errorCode: isKnown ? error.code : 'unexpected',
      // The matched count is the only detail worded for people.
      errorDetail:
        isKnown && error.code === 'tooManyPeople' ? error.detail : null,
      listRemoved,
    });

    if (listRemoved) {
      this.removedAudiences.set(list.id, {
        audience: { ...this.toDetails(list, mapping), subscriberCount: 0 },
        removedAt: Date.now(),
      });
    }
  }

  // Built in memory (a 50,000-row file is a few MB) so no copy is left on disk.
  private async buildImportFile({
    listId,
    pages,
    optedOutEmails,
  }: {
    listId: number;
    pages: SyncTarget['pages'];
    optedOutEmails: Set<string>;
  }): Promise<Blob> {
    const chunks = [CAMPAIGN_AUDIENCE_CSV_HEADER];
    const seenEmails = new Set<string>();
    let matchedCount = 0;
    let skippedCount = 0;
    let optedOutCount = 0;
    let queuedCount = 0;

    for await (const page of pages) {
      let chunk = '';

      for (const member of page.members) {
        matchedCount++;

        if (!isDefined(member) || seenEmails.has(member.email)) {
          skippedCount++;
          continue;
        }

        seenEmails.add(member.email);

        if (optedOutEmails.has(member.email)) {
          optedOutCount++;
          continue;
        }

        queuedCount++;
        chunk += formatCampaignAudienceCsvLine(member);
      }

      chunks.push(chunk);
      this.updateSync(listId, {
        matchedCount,
        skippedCount,
        optedOutCount,
        queuedCount,
      });
    }

    return new Blob(chunks, { type: 'text/csv' });
  }

  private async removeUnfilledList(
    workspaceId: string,
    listId: number,
  ): Promise<boolean> {
    try {
      await this.listmonkClientService.request({
        method: 'DELETE',
        path: `/api/lists/${listId}`,
        ignoredErrorStatuses: [404],
      });
      await this.campaignAudienceStoreService.removeMapping(
        workspaceId,
        listId,
      );

      return true;
    } catch (error) {
      this.logger.warn(
        `Unfilled audience ${listId} not removed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return false;
    }
  }

  private listRecentlyRemovedAudiences(): CampaignAudienceDetailsDTO[] {
    const oldestShown =
      Date.now() -
      CAMPAIGN_AUDIENCE_LIMITS.removedAudienceVisibleInMilliseconds;

    for (const [listId, { removedAt }] of this.removedAudiences) {
      if (removedAt < oldestShown) {
        this.removedAudiences.delete(listId);
      }
    }

    return [...this.removedAudiences.values()].map(({ audience }) => ({
      ...audience,
      sync: this.syncs.get(audience.id) ?? audience.sync,
    }));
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

  private async withReservedName<TResult>(
    name: string,
    create: () => Promise<TResult>,
  ): Promise<TResult> {
    const key = name.toLowerCase();

    if (this.namesBeingCreated.has(key)) {
      throw this.buildNameTakenError(name);
    }

    this.namesBeingCreated.add(key);

    try {
      return await create();
    } finally {
      this.namesBeingCreated.delete(key);
    }
  }

  private async assertNameIsFree(name: string): Promise<void> {
    const { results: lists } = await this.listmonkClientService.request<
      ListmonkPage<ListmonkList>
    >({ method: 'GET', path: '/api/lists?per_page=all' });

    if (lists.some((list) => list.name.toLowerCase() === name.toLowerCase())) {
      throw this.buildNameTakenError(name);
    }
  }

  private buildNameTakenError(name: string): UserInputError {
    return new UserInputError('Audience name already used', {
      userFriendlyMessage: msg`An audience named "${name}" already exists. Pick another name.`,
    });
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

  // Record permission errors pass through to the resolver's filters.
  private async openPeopleOrThrow(
    query: CampaignAudiencePersonQuery,
  ): Promise<CampaignAudiencePeopleReader> {
    let reader: CampaignAudiencePeopleReader;

    try {
      reader = await this.campaignAudiencePeopleService.openPeople(query);
    } catch (error) {
      if (
        error instanceof CampaignAudienceSyncException &&
        error.code === 'tooManyPeople'
      ) {
        const matchedCount = error.detail ?? '';

        throw new UserInputError('Too many people in the view', {
          userFriendlyMessage: msg`The view matches ${matchedCount} people; an audience can have up to 100,000. Narrow its filters.`,
        });
      }

      throw error;
    }

    if (
      reader.totalCount === 0 ||
      (!reader.hasMorePages && reader.firstPageValidCount === 0)
    ) {
      throw new UserInputError('No one with a valid email in the view', {
        userFriendlyMessage: msg`No one in this view has a valid primary email.`,
      });
    }

    return reader;
  }

  private createList(name: string): Promise<ListmonkList> {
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
    const maxLength = CAMPAIGN_AUDIENCE_LIMITS.nameMaxLength;

    if (!isNonEmptyString(trimmedName) || trimmedName.length > maxLength) {
      throw new UserInputError('Invalid audience name', {
        userFriendlyMessage: msg`Give the audience a name of up to ${maxLength} characters.`,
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
