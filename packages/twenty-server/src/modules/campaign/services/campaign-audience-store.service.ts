import { Injectable, Logger } from '@nestjs/common';

import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { CAMPAIGN_AUDIENCES_FILE_NAME } from 'src/modules/campaign/constants/campaign-audiences-file-name.constant';
import { type CampaignAudienceMapping } from 'src/modules/campaign/types/campaign-audience-mapping.type';
import { parseCampaignAudiencesStrict } from 'src/modules/campaign/utils/parse-campaign-audiences.util';
import { isFlolabsMailWorkspace } from 'src/modules/sending-domain/utils/is-flolabs-mail-workspace.util';

// Same write discipline as SendingBrandService: queued, strict parse, tmp + rename.
@Injectable()
export class CampaignAudienceStoreService {
  private readonly logger = new Logger(CampaignAudienceStoreService.name);

  private pendingWrite: Promise<unknown> = Promise.resolve();

  async listMappings(workspaceId: string): Promise<CampaignAudienceMapping[]> {
    const directory = this.getDirectory(workspaceId);

    if (!isDefined(directory)) {
      return [];
    }

    try {
      return parseCampaignAudiencesStrict(
        await this.readFileContent(directory),
      );
    } catch (error) {
      this.logger.warn(
        `Ignoring unreadable ${CAMPAIGN_AUDIENCES_FILE_NAME}: ${String(error)}`,
      );

      return [];
    }
  }

  async getMapping(
    workspaceId: string,
    listId: number,
  ): Promise<CampaignAudienceMapping | null> {
    const mappings = await this.listMappings(workspaceId);

    return mappings.find((mapping) => mapping.listId === listId) ?? null;
  }

  async saveMapping(
    workspaceId: string,
    mapping: CampaignAudienceMapping,
  ): Promise<void> {
    await this.updateMappings(
      this.getDirectoryOrThrow(workspaceId),
      (mappings) => [
        ...mappings.filter(({ listId }) => listId !== mapping.listId),
        mapping,
      ],
    );
  }

  async removeMapping(workspaceId: string, listId: number): Promise<void> {
    await this.updateMappings(
      this.getDirectoryOrThrow(workspaceId),
      (mappings) => mappings.filter((mapping) => mapping.listId !== listId),
    );
  }

  async markSynced({
    workspaceId,
    listId,
    viewName,
    syncedAt,
  }: {
    workspaceId: string;
    listId: number;
    viewName?: string;
    syncedAt: string;
  }): Promise<void> {
    await this.updateMappings(
      this.getDirectoryOrThrow(workspaceId),
      (mappings) =>
        mappings.map((mapping) =>
          mapping.listId === listId
            ? {
                ...mapping,
                viewName: viewName ?? mapping.viewName,
                lastSyncedAt: syncedAt,
              }
            : mapping,
        ),
    );
  }

  // Checked before a Listmonk list is created, so a broken file leaves no list without its mapping.
  async assertWritable(workspaceId: string): Promise<void> {
    const directory = this.getDirectoryOrThrow(workspaceId);

    try {
      parseCampaignAudiencesStrict(await this.readFileContent(directory));
    } catch (error) {
      this.logger.warn(
        `Unreadable ${CAMPAIGN_AUDIENCES_FILE_NAME}: ${String(error)}`,
      );

      throw new UserInputError(
        `${CAMPAIGN_AUDIENCES_FILE_NAME} is unreadable`,
        {
          userFriendlyMessage: msg`The audiences file on the server is unreadable. Ask an administrator.`,
        },
      );
    }
  }

  private getDirectory(workspaceId: string): string | null {
    const directory = process.env.FLOLABS_SENDING_DOMAINS_DIR;

    return isNonEmptyString(directory) && isFlolabsMailWorkspace(workspaceId)
      ? directory
      : null;
  }

  private getDirectoryOrThrow(workspaceId: string): string {
    const directory = this.getDirectory(workspaceId);

    if (!isDefined(directory)) {
      throw new UserInputError('Audiences are not set up on this server', {
        userFriendlyMessage: msg`Audiences are not set up on this server.`,
      });
    }

    return directory;
  }

  // Null only when the file does not exist yet.
  private async readFileContent(directory: string): Promise<string | null> {
    try {
      return await readFile(
        join(directory, CAMPAIGN_AUDIENCES_FILE_NAME),
        'utf8',
      );
    } catch (error) {
      if (isObject(error) && 'code' in error && error.code === 'ENOENT') {
        return null;
      }

      throw error;
    }
  }

  private async updateMappings(
    directory: string,
    update: (mappings: CampaignAudienceMapping[]) => CampaignAudienceMapping[],
  ): Promise<void> {
    const write = this.pendingWrite.then(async () => {
      const content = await this.readFileContent(directory);
      const mappings = update(parseCampaignAudiencesStrict(content));
      const target = join(directory, CAMPAIGN_AUDIENCES_FILE_NAME);
      const temporary = `${target}.${randomUUID()}.tmp`;

      try {
        await writeFile(temporary, `${JSON.stringify(mappings, null, 2)}\n`);
        await rename(temporary, target);
      } catch (error) {
        await rm(temporary, { force: true });
        throw error;
      }
    });

    this.pendingWrite = write.catch(() => undefined);

    return write;
  }
}
