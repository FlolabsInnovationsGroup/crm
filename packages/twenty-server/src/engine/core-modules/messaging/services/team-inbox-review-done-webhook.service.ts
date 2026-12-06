import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { TeamInboxManualReviewHistoryService } from 'src/engine/core-modules/messaging/services/team-inbox-manual-review-history.service';
import { getManualReviewApplicantEmail } from 'src/engine/core-modules/messaging/utils/get-manual-review-applicant-email.util';
import {
  getReviewDoneWebhookConfig,
  type ReviewDoneWebhookConfig,
} from 'src/engine/core-modules/messaging/utils/get-review-done-webhook-config.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type MessageWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message.workspace-entity';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

const REQUEST_TIMEOUT_MS = 10_000;
const RETRY_DELAYS_MS = [2_000, 8_000];
// A card that groups several emails is marked done one thread at a time.
const SAME_DONE_WINDOW_MS = 60_000;

export type ReviewDonePayload = {
  applicantEmail: string;
  doneAt: string;
  doneBy: string;
};

const sleep = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const isRetryableStatus = (status: number) =>
  status === 408 || status === 429 || status >= 500;

// Tells n8n a Needs review card was done, so it can end the applicant's
// reminder pause. One request per Done; n8n deduplicates on applicantEmail
// and doneAt, so retries reuse the same body.
@Injectable()
export class TeamInboxReviewDoneWebhookService {
  private readonly logger = new Logger(TeamInboxReviewDoneWebhookService.name);
  private readonly recentDoneByApplicant = new Map<
    string,
    { doneAt: string; firstDoneAtMs: number }
  >();

  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly teamInboxManualReviewHistoryService: TeamInboxManualReviewHistoryService,
  ) {}

  // Never rejects: the Done is already saved and must not fail because of n8n.
  async notifyDone({
    workspaceId,
    messageThreadId,
    doneAt,
    doneBy,
  }: {
    workspaceId: string;
    messageThreadId: string;
    doneAt: string;
    doneBy: Pick<WorkspaceMemberWorkspaceEntity, 'name' | 'userEmail'>;
  }): Promise<void> {
    const config = getReviewDoneWebhookConfig();

    if (!isDefined(config)) {
      return;
    }

    try {
      const applicantEmail = await this.getApplicantEmail(
        workspaceId,
        messageThreadId,
      );

      if (!isDefined(applicantEmail)) {
        return;
      }

      await this.post(config, {
        applicantEmail,
        doneAt: this.getSharedDoneAt(
          `${workspaceId}:${applicantEmail}`,
          doneAt,
        ),
        doneBy:
          [doneBy.name?.firstName?.trim(), doneBy.name?.lastName?.trim()]
            .filter(isNonEmptyString)
            .join(' ') ||
          (doneBy.userEmail ?? ''),
      });
    } catch (error) {
      this.logger.warn(
        `Could not tell n8n that review thread ${messageThreadId} was done: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }

  // Reusing the first doneAt lets n8n's applicantEmail + doneAt dedup absorb
  // the other threads of a grouped card. Per process only.
  private getSharedDoneAt(key: string, doneAt: string): string {
    const now = Date.now();

    for (const [entryKey, entry] of this.recentDoneByApplicant) {
      if (now - entry.firstDoneAtMs >= SAME_DONE_WINDOW_MS) {
        this.recentDoneByApplicant.delete(entryKey);
      }
    }

    const recent = this.recentDoneByApplicant.get(key);

    if (isDefined(recent)) {
      return recent.doneAt;
    }

    this.recentDoneByApplicant.set(key, { doneAt, firstDoneAtMs: now });

    return doneAt;
  }

  private async getApplicantEmail(
    workspaceId: string,
    messageThreadId: string,
  ): Promise<string | null> {
    // The card is read from the thread's first email, as in the inbox.
    const firstMessage =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.workspaceOrmManager
            .getRepository<MessageWorkspaceEntity>('message', {
              shouldBypassPermissionChecks: true,
            })
            .findOne({
              where: { messageThreadId },
              select: { id: true, subject: true },
              order: { receivedAt: 'ASC' },
            }),
        buildSystemAuthContext(workspaceId),
      );

    const applicantEmail = getManualReviewApplicantEmail(
      firstMessage?.subject ?? '',
    );

    if (!isDefined(applicantEmail)) {
      return null;
    }

    const ownHandles =
      await this.teamInboxManualReviewHistoryService.getWorkspaceMailboxHandles(
        workspaceId,
      );

    return ownHandles.has(applicantEmail) ? null : applicantEmail;
  }

  // Errors name the status or error type only, never the URL or headers.
  private async post(
    config: ReviewDoneWebhookConfig,
    payload: ReviewDonePayload,
  ): Promise<void> {
    const body = JSON.stringify(payload);
    let failure = '';

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      if (attempt > 0) {
        await sleep(RETRY_DELAYS_MS[attempt - 1]);
      }

      try {
        const response = await fetch(config.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-FloLabs-Secret': config.secret,
          },
          body,
          // A redirect would forward the secret to another host.
          redirect: 'error',
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (response.ok) {
          return;
        }

        failure = `n8n answered ${response.status}`;

        if (!isRetryableStatus(response.status)) {
          break;
        }
      } catch (error) {
        failure = `request failed (${error instanceof Error ? error.name : 'unknown error'})`;
      }
    }

    throw new Error(failure);
  }
}
