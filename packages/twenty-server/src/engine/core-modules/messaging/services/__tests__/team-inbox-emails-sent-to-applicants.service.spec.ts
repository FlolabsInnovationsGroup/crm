import { Test } from '@nestjs/testing';

import { MessageParticipantRole } from 'twenty-shared/types';

import { TeamInboxApplicantReplyTimeService } from 'src/engine/core-modules/messaging/services/team-inbox-applicant-reply-time.service';
import { TeamInboxEmailsSentToApplicantsService } from 'src/engine/core-modules/messaging/services/team-inbox-emails-sent-to-applicants.service';
import { TeamInboxManualReviewHistoryService } from 'src/engine/core-modules/messaging/services/team-inbox-manual-review-history.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const CARD_THREAD = '11111111-1111-4111-8111-111111111111';
const CARD_RECEIVED_AT = new Date('2026-11-20T10:00:00Z');

const participant = (
  messageId: string,
  role: MessageParticipantRole,
  handle: string,
  displayName: string | null = null,
) => ({ id: `${messageId}-${role}`, messageId, role, handle, displayName });

describe('TeamInboxEmailsSentToApplicantsService', () => {
  const replyQueryBuilder = {
    select: jest.fn(),
    addSelect: jest.fn(),
    innerJoin: jest.fn(),
    where: jest.fn(),
    andWhere: jest.fn(),
    getRawMany: jest.fn(),
  };
  const participantRepository = {
    find: jest.fn(),
    createQueryBuilder: jest.fn(() => replyQueryBuilder),
  };
  const messageRepository = { find: jest.fn() };
  const repositories: Record<string, unknown> = {
    messageParticipant: participantRepository,
    message: messageRepository,
  };
  const workspaceOrmManager = {
    executeInWorkspaceContext: jest.fn((callback: () => unknown) => callback()),
    getRepository: jest.fn((name: string) => repositories[name]),
  };
  const historyService = {
    getWorkspaceMailboxHandles: jest.fn(),
    getReviewReceivedAtByThreadId: jest.fn(),
    getFullyVisibleThreadIds: jest.fn(),
  };

  let service: TeamInboxEmailsSentToApplicantsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    for (const method of [
      'select',
      'addSelect',
      'innerJoin',
      'where',
      'andWhere',
    ] as const) {
      replyQueryBuilder[method].mockReturnValue(replyQueryBuilder);
    }
    replyQueryBuilder.getRawMany.mockResolvedValue([]);
    historyService.getWorkspaceMailboxHandles.mockResolvedValue(
      new Set(['hr@flolabs.test']),
    );
    historyService.getReviewReceivedAtByThreadId.mockResolvedValue(
      new Map([[CARD_THREAD, CARD_RECEIVED_AT]]),
    );
    historyService.getFullyVisibleThreadIds.mockImplementation(
      async (threadIds: string[]) =>
        new Set(threadIds.filter((threadId) => threadId !== 'hidden-thread')),
    );

    const module = await Test.createTestingModule({
      providers: [
        TeamInboxEmailsSentToApplicantsService,
        TeamInboxApplicantReplyTimeService,
        { provide: WorkspaceOrmManager, useValue: workspaceOrmManager },
        {
          provide: TeamInboxManualReviewHistoryService,
          useValue: historyService,
        },
      ],
    }).compile();

    service = module.get(TeamInboxEmailsSentToApplicantsService);
  });

  const run = () =>
    service.getEmailsSentToApplicants({
      workspaceId: 'workspace-id',
      workspaceMemberId: 'member-id',
      items: [
        { messageThreadId: CARD_THREAD, applicantEmail: 'Ada@Gmail.com' },
      ],
    });

  it('returns the newest visible email our mailbox sent, with its sender and new text', async () => {
    participantRepository.find
      .mockResolvedValueOnce([
        { id: 'p1', messageId: 'reply' },
        { id: 'p2', messageId: 'hidden' },
      ])
      .mockResolvedValueOnce([
        participant(
          'reply',
          MessageParticipantRole.FROM,
          'hr@flolabs.test',
          'Nago',
        ),
        participant('reply', MessageParticipantRole.TO, 'ada@gmail.com'),
        participant('hidden', MessageParticipantRole.FROM, 'hr@flolabs.test'),
        participant('hidden', MessageParticipantRole.TO, 'ada@gmail.com'),
      ]);
    messageRepository.find
      .mockResolvedValueOnce([
        {
          id: 'reply',
          receivedAt: new Date('2026-11-21T10:00:00Z'),
          messageThreadId: 'reply-thread',
          subject: 'Re: Internship',
        },
        {
          id: 'hidden',
          receivedAt: new Date('2026-11-22T10:00:00Z'),
          messageThreadId: 'hidden-thread',
          subject: 'Private',
        },
      ])
      .mockResolvedValueOnce([
        { id: 'reply', text: 'See you Monday.\n> earlier question' },
      ]);

    expect(await run()).toEqual([
      {
        messageThreadId: CARD_THREAD,
        sentAt: new Date('2026-11-21T10:00:00Z'),
        subject: 'Re: Internship',
        excerpt: 'See you Monday.',
        senderName: 'Nago',
        senderEmail: 'hr@flolabs.test',
        replyReceivedAt: null,
      },
    ]);
  });

  describe('when n8n answers before its review email arrives', () => {
    const REPLY_AT = '2026-11-30T17:09:00.000Z';
    const AUTO_ANSWER_AT = new Date('2026-11-30T17:24:00Z');

    beforeEach(() => {
      historyService.getReviewReceivedAtByThreadId.mockResolvedValue(
        new Map([[CARD_THREAD, new Date('2026-11-30T17:24:30Z')]]),
      );
      participantRepository.find
        .mockResolvedValueOnce([{ id: 'p1', messageId: 'auto' }])
        .mockResolvedValueOnce([
          participant('auto', MessageParticipantRole.FROM, 'hr@flolabs.test'),
          participant('auto', MessageParticipantRole.TO, 'ada@gmail.com'),
        ]);
      messageRepository.find
        .mockResolvedValueOnce([
          {
            id: 'auto',
            receivedAt: AUTO_ANSWER_AT,
            messageThreadId: 'auto-thread',
            subject: 'Next steps',
          },
        ])
        .mockResolvedValueOnce([]);
    });

    it('counts the answer from the applicant reply', async () => {
      replyQueryBuilder.getRawMany.mockResolvedValue([
        { handle: 'ada@gmail.com', receivedAt: REPLY_AT },
      ]);

      expect(await run()).toEqual([
        expect.objectContaining({
          messageThreadId: CARD_THREAD,
          sentAt: AUTO_ANSWER_AT,
          replyReceivedAt: new Date(REPLY_AT),
        }),
      ]);
      expect(participantRepository.find).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: expect.objectContaining({
            createdAt: expect.objectContaining({ _value: new Date(REPLY_AT) }),
          }),
        }),
      );
    });

    it('falls back to the review email when the reply is not found', async () => {
      expect(await run()).toEqual([]);
    });
  });

  it('searches every page, from the card on, without drafts or campaigns', async () => {
    participantRepository.find
      .mockResolvedValueOnce(
        Array.from({ length: 1_000 }, (_, index) => ({
          id: `p1-${String(index).padStart(4, '0')}`,
          messageId: 'a',
        })),
      )
      .mockResolvedValueOnce([{ id: 'p2', messageId: 'b' }])
      .mockResolvedValueOnce([]);
    messageRepository.find.mockResolvedValue([]);

    expect(await run()).toEqual([]);

    expect(participantRepository.find).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: expect.objectContaining({
          handle: expect.objectContaining({ _value: ['ada@gmail.com'] }),
        }),
      }),
    );
    expect(participantRepository.find.mock.calls[1][0].where.id).toEqual(
      expect.objectContaining({ _value: 'p1-0999' }),
    );
    expect(messageRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: expect.objectContaining({ _value: ['a', 'b'] }),
          isDraft: false,
          messageCampaignId: expect.objectContaining({ _type: 'isNull' }),
        }),
      }),
    );
  });

  it('ignores our own mailboxes as applicants', async () => {
    expect(
      await service.getEmailsSentToApplicants({
        workspaceId: 'workspace-id',
        workspaceMemberId: 'member-id',
        items: [
          { messageThreadId: CARD_THREAD, applicantEmail: 'HR@flolabs.test' },
        ],
      }),
    ).toEqual([]);
    expect(participantRepository.find).not.toHaveBeenCalled();
  });
});
