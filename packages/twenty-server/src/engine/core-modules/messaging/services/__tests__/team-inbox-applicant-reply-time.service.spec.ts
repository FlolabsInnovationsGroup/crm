import { Test } from '@nestjs/testing';

import { MessageParticipantRole } from 'twenty-shared/types';

import { TeamInboxApplicantReplyTimeService } from 'src/engine/core-modules/messaging/services/team-inbox-applicant-reply-time.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const ADA_THREAD = '11111111-1111-4111-8111-111111111111';
const BOB_THREAD = '22222222-2222-4222-8222-222222222222';
const NEW_THREAD = '33333333-3333-4333-8333-333333333333';

describe('TeamInboxApplicantReplyTimeService', () => {
  const queryBuilder = {
    select: jest.fn(),
    addSelect: jest.fn(),
    innerJoin: jest.fn(),
    where: jest.fn(),
    andWhere: jest.fn(),
    getRawMany: jest.fn(),
  };
  const participantRepository = {
    createQueryBuilder: jest.fn(() => queryBuilder),
  };
  const workspaceOrmManager = {
    getRepository: jest.fn(() => participantRepository),
  };

  let service: TeamInboxApplicantReplyTimeService;

  beforeEach(async () => {
    jest.clearAllMocks();
    for (const method of [
      'select',
      'addSelect',
      'innerJoin',
      'where',
      'andWhere',
    ] as const) {
      queryBuilder[method].mockReturnValue(queryBuilder);
    }

    const module = await Test.createTestingModule({
      providers: [
        TeamInboxApplicantReplyTimeService,
        { provide: WorkspaceOrmManager, useValue: workspaceOrmManager },
      ],
    }).compile();

    service = module.get(TeamInboxApplicantReplyTimeService);
  });

  it('finds every reply in one bounded query and leaves out cards without one', async () => {
    queryBuilder.getRawMany.mockResolvedValue([
      { handle: 'ada@x.com', receivedAt: '2026-11-30T17:09:00.000Z' },
      { handle: 'nada@x.com', receivedAt: '2026-11-30T17:20:00.000Z' },
      { handle: 'bob@x.com', receivedAt: new Date('2026-11-25T08:00:00Z') },
    ]);

    const replyReceivedAtByThreadId =
      await service.getReplyReceivedAtByThreadId([
        {
          messageThreadId: ADA_THREAD,
          applicantEmail: 'ada@x.com',
          reviewReceivedAt: new Date('2026-11-30T17:24:30Z'),
        },
        {
          messageThreadId: BOB_THREAD,
          applicantEmail: 'Bob@X.com',
          reviewReceivedAt: new Date('2026-11-25T08:05:00Z'),
        },
        {
          messageThreadId: NEW_THREAD,
          applicantEmail: 'ada@x.com',
          reviewReceivedAt: new Date('2026-11-20T10:00:00Z'),
        },
      ]);

    expect(replyReceivedAtByThreadId).toEqual(
      new Map([
        [ADA_THREAD, new Date('2026-11-30T17:09:00Z')],
        [BOB_THREAD, new Date('2026-11-25T08:00:00Z')],
      ]),
    );
    expect(queryBuilder.getRawMany).toHaveBeenCalledTimes(1);
    expect(queryBuilder.where).toHaveBeenCalledWith(expect.any(String), {
      role: MessageParticipantRole.FROM,
    });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(expect.any(String), {
      applicantEmails: ['ada@x.com', 'bob@x.com'],
    });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(expect.any(String), {
      from: new Date('2026-11-17T10:00:00Z'),
      until: new Date('2026-11-30T17:24:30Z'),
    });
  });

  it('does not query without cards', async () => {
    expect(await service.getReplyReceivedAtByThreadId([])).toEqual(new Map());
    expect(participantRepository.createQueryBuilder).not.toHaveBeenCalled();
  });
});
