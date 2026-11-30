import { Injectable } from '@nestjs/common';

import { MessageParticipantRole } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import {
  APPLICANT_REPLY_LOOK_BACK_MS,
  pickApplicantReplyReceivedAt,
} from 'src/engine/core-modules/messaging/utils/pick-applicant-reply-received-at.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';

type ApplicantReplyTimeItem = {
  messageThreadId: string;
  applicantEmail: string;
  reviewReceivedAt: Date;
};

@Injectable()
export class TeamInboxApplicantReplyTimeService {
  constructor(private readonly workspaceOrmManager: WorkspaceOrmManager) {}

  // Must run inside a workspace context. Keyed by review thread; items whose
  // reply is not found are left out.
  async getReplyReceivedAtByThreadId(
    items: ApplicantReplyTimeItem[],
  ): Promise<Map<string, Date>> {
    if (!isNonEmptyArray(items)) {
      return new Map();
    }

    const reviewTimes = items.map((item) => item.reviewReceivedAt.getTime());

    const rows = await this.workspaceOrmManager
      .getRepository<MessageParticipantWorkspaceEntity>('messageParticipant', {
        shouldBypassPermissionChecks: true,
      })
      .createQueryBuilder('messageParticipant')
      .select('messageParticipant.handle', 'handle')
      .addSelect('message.receivedAt', 'receivedAt')
      .innerJoin('messageParticipant.message', 'message')
      .where('messageParticipant.role = :role', {
        role: MessageParticipantRole.FROM,
      })
      .andWhere('LOWER(messageParticipant.handle) IN (:...applicantEmails)', {
        applicantEmails: [
          ...new Set(
            items.map((item) => item.applicantEmail.trim().toLowerCase()),
          ),
        ],
      })
      .andWhere('message.receivedAt BETWEEN :from AND :until', {
        from: new Date(Math.min(...reviewTimes) - APPLICANT_REPLY_LOOK_BACK_MS),
        until: new Date(Math.max(...reviewTimes)),
      })
      .getRawMany<{
        handle: string | null;
        receivedAt: Date | string | null;
      }>();

    const sentMessages = rows.flatMap(({ handle, receivedAt }) =>
      isDefined(receivedAt)
        ? [{ handle, receivedAt: new Date(receivedAt) }]
        : [],
    );

    return new Map(
      items.flatMap((item) => {
        const replyReceivedAt = pickApplicantReplyReceivedAt({
          sentMessages,
          applicantEmail: item.applicantEmail,
          reviewReceivedAt: item.reviewReceivedAt,
        });

        return isDefined(replyReceivedAt)
          ? [[item.messageThreadId, replyReceivedAt] as const]
          : [];
      }),
    );
  }
}
