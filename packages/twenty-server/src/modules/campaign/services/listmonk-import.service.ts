import { Injectable } from '@nestjs/common';

import { openAsBlob } from 'node:fs';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isString } from '@sniptt/guards';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { type ListmonkImportStatus } from 'src/modules/campaign/types/listmonk-import.type';
import { buildListmonkImportForm } from 'src/modules/campaign/utils/build-listmonk-import-form.util';

const IMPORT_PATH = '/api/import/subscribers';

const isImportRunning = ({ status }: ListmonkImportStatus): boolean =>
  status === 'importing' || status === 'stopping';

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

// Listmonk runs one subscriber import at a time for the whole server, so the
// CRM queues its own imports and refuses to start next to one begun in Listmonk.
@Injectable()
export class ListmonkImportService {
  private queue: Promise<unknown> = Promise.resolve();

  private queuedTaskCount = 0;

  constructor(private readonly listmonkClientService: ListmonkClientService) {}

  async assertNoOutsideImport(): Promise<void> {
    if (this.queuedTaskCount > 0) {
      return;
    }

    if (isImportRunning(await this.getStatus())) {
      throw new UserInputError('A Listmonk import is already running', {
        userFriendlyMessage: msg`The campaign server is already importing subscribers. Try again when that import has finished.`,
      });
    }
  }

  enqueue<TResult>(task: () => Promise<TResult>): Promise<TResult> {
    this.queuedTaskCount++;

    const run = this.queue.then(task).finally(() => {
      this.queuedTaskCount--;
    });

    this.queue = run.catch(() => undefined);

    return run;
  }

  async importFile({
    listId,
    filePath,
    onProgress,
  }: {
    listId: number;
    filePath: string;
    onProgress: (status: ListmonkImportStatus) => void;
  }): Promise<ListmonkImportStatus> {
    if (isImportRunning(await this.getStatus())) {
      throw new CampaignAudienceSyncException('importAlreadyRunning');
    }

    const form = buildListmonkImportForm({
      listId,
      file: await openAsBlob(filePath, { type: 'text/csv' }),
      fileName: `crm-audience-${listId}.csv`,
    });

    try {
      await this.listmonkClientService.request({
        method: 'POST',
        path: IMPORT_PATH,
        body: form,
        timeoutInMilliseconds:
          CAMPAIGN_AUDIENCE_LIMITS.importUploadTimeoutInMilliseconds,
      });
    } catch (error) {
      if (error instanceof Error && /already running/i.test(error.message)) {
        throw new CampaignAudienceSyncException('importAlreadyRunning');
      }

      throw error;
    }

    return this.waitForImport(onProgress);
  }

  private async waitForImport(
    onProgress: (status: ListmonkImportStatus) => void,
  ): Promise<ListmonkImportStatus> {
    const deadline =
      Date.now() + CAMPAIGN_AUDIENCE_LIMITS.importMaxWaitInMilliseconds;

    for (;;) {
      const status = await this.getStatus();

      onProgress(status);

      if (status.status === 'finished') {
        return status;
      }

      // "none" means the import was stopped and cleared in Listmonk.
      if (status.status === 'failed' || status.status === 'none') {
        throw new CampaignAudienceSyncException(
          'importFailed',
          await this.getLastLogLine(),
        );
      }

      if (Date.now() >= deadline) {
        throw new CampaignAudienceSyncException('importTimedOut');
      }

      await wait(CAMPAIGN_AUDIENCE_LIMITS.importPollIntervalInMilliseconds);
    }
  }

  private getStatus(): Promise<ListmonkImportStatus> {
    return this.listmonkClientService.request<ListmonkImportStatus>({
      method: 'GET',
      path: IMPORT_PATH,
    });
  }

  private async getLastLogLine(): Promise<string | null> {
    const logs = await this.listmonkClientService
      .request<unknown>({ method: 'GET', path: `${IMPORT_PATH}/logs` })
      .catch(() => null);

    if (!isString(logs)) {
      return null;
    }

    const lines = logs
      .split('\n')
      .map((line) => line.trim())
      .filter(isNonEmptyString);

    return lines[lines.length - 1]?.slice(0, 300) ?? null;
  }
}
