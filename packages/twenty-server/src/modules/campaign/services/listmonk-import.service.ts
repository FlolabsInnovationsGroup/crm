import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { type ListmonkImportStatus } from 'src/modules/campaign/types/listmonk-import.type';
import { type ListmonkList } from 'src/modules/campaign/types/listmonk.type';
import { buildListmonkImportForm } from 'src/modules/campaign/utils/build-listmonk-import-form.util';

const IMPORT_PATH = '/api/import/subscribers';

const isImportRunning = ({ status }: ListmonkImportStatus): boolean =>
  status === 'importing' || status === 'stopping';

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export const buildListmonkImportFileName = (listId: number): string =>
  `crm-audience-${listId}.csv`;

// Listmonk runs one subscriber import at a time for the whole server, so the
// CRM queues its own imports and refuses to start next to one begun in Listmonk.
@Injectable()
export class ListmonkImportService {
  private readonly logger = new Logger(ListmonkImportService.name);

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
    file,
    onUpload,
    onProgress,
  }: {
    listId: number;
    file: Blob;
    // Called just before the file is sent; from then on Listmonk may add people.
    onUpload: () => void;
    onProgress: (importedCount: number) => void;
  }): Promise<{ importedCount: number }> {
    if (isImportRunning(await this.getStatus())) {
      throw new CampaignAudienceSyncException('importAlreadyRunning');
    }

    const fileName = buildListmonkImportFileName(listId);
    const countBefore = await this.getListSubscriberCount(listId);

    onUpload();

    try {
      await this.listmonkClientService.request({
        method: 'POST',
        path: IMPORT_PATH,
        body: buildListmonkImportForm({ listId, file, fileName }),
        timeoutInMilliseconds:
          CAMPAIGN_AUDIENCE_LIMITS.importUploadTimeoutInMilliseconds,
      });
    } catch (error) {
      if (error instanceof Error && /already running/i.test(error.message)) {
        throw new CampaignAudienceSyncException('importAlreadyRunning');
      }

      throw error;
    }

    return this.waitForImport({ listId, fileName, countBefore, onProgress });
  }

  // Listmonk keeps one status for the last import only, so a status for another
  // file, or "none" after a reset, means ours ended; the list count tells how.
  private async waitForImport({
    listId,
    fileName,
    countBefore,
    onProgress,
  }: {
    listId: number;
    fileName: string;
    countBefore: number;
    onProgress: (importedCount: number) => void;
  }): Promise<{ importedCount: number }> {
    const deadline =
      Date.now() + CAMPAIGN_AUDIENCE_LIMITS.importMaxWaitInMilliseconds;

    for (;;) {
      const status = await this.getStatus();

      if (status.name !== fileName || status.status === 'none') {
        return this.confirmByListCount(listId, countBefore);
      }

      if (status.status === 'finished') {
        return { importedCount: status.imported };
      }

      if (status.status === 'failed') {
        this.logger.warn(
          `Listmonk import of ${fileName} failed: ${(await this.getLastLogLine()) ?? 'no log line'}`,
        );
        throw new CampaignAudienceSyncException('importFailed');
      }

      onProgress(status.imported);

      if (Date.now() >= deadline) {
        throw new CampaignAudienceSyncException('importTimedOut');
      }

      await wait(CAMPAIGN_AUDIENCE_LIMITS.importPollIntervalInMilliseconds);
    }
  }

  // A list that had subscribers keeps them, so only an empty list proves a failure.
  private async confirmByListCount(
    listId: number,
    countBefore: number,
  ): Promise<{ importedCount: number }> {
    const countAfter = await this.getListSubscriberCount(listId);

    if (countAfter === 0) {
      throw new CampaignAudienceSyncException('importFailed');
    }

    return { importedCount: Math.max(countAfter - countBefore, 0) };
  }

  private async getListSubscriberCount(listId: number): Promise<number> {
    const list = await this.listmonkClientService.request<ListmonkList | null>({
      method: 'GET',
      path: `/api/lists/${listId}`,
      ignoredErrorStatuses: [404],
    });

    return isDefined(list) ? (list.subscriber_count ?? 0) : 0;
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
