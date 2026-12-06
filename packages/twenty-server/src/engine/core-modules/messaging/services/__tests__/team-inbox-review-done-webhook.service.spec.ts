import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { TeamInboxManualReviewHistoryService } from 'src/engine/core-modules/messaging/services/team-inbox-manual-review-history.service';
import { TeamInboxReviewDoneWebhookService } from 'src/engine/core-modules/messaging/services/team-inbox-review-done-webhook.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const WEBHOOK_URL = 'https://n8n.flolabs.test/webhook/review-done';
const SECRET = 'test-secret-value';
const DONE_AT = '2026-12-06T09:30:00.000Z';
const DONE_BY = {
  name: { firstName: 'Nago', lastName: 'Ali' },
  userEmail: 'nago@flolabs.test',
};

const SUBJECT_BY_THREAD_ID: Record<string, string> = {
  'ada-thread':
    '[Reply triage] question (CONTACTED already sent): Ada@Example.com - Re: Internship',
  'ada-approval-thread': 'APPROVAL NEEDED (Form 1) for ada@example.com',
  'ada-stuck-thread': '[Stuck applicant] ada@example.com',
  'grace-thread': '[Stuck applicant] grace@example.com',
  'automation-thread':
    '[n8n] Recruitment automation needs attention: hr@flolabs.test',
  'own-mailbox-thread': '[Stuck applicant] hr@flolabs.test',
};

describe('TeamInboxReviewDoneWebhookService', () => {
  const fetchMock = jest.fn();
  const messageRepository = {
    findOne: jest.fn(
      async ({ where }: { where: { messageThreadId: string } }) => ({
        id: 'message-id',
        subject: SUBJECT_BY_THREAD_ID[where.messageThreadId] ?? null,
      }),
    ),
  };
  const workspaceOrmManager = {
    executeInWorkspaceContext: jest.fn((callback: () => unknown) => callback()),
    getRepository: jest.fn(() => messageRepository),
  };
  const historyService = {
    getWorkspaceMailboxHandles: jest.fn(
      async () => new Set(['hr@flolabs.test']),
    ),
  };

  let service: TeamInboxReviewDoneWebhookService;
  let loggedMessages: string[];

  beforeEach(async () => {
    jest.clearAllMocks();
    fetchMock.mockReset();
    global.fetch = fetchMock;
    process.env.FLOLABS_REVIEW_DONE_WEBHOOK_URL = WEBHOOK_URL;
    process.env.FLOLABS_REVIEW_DONE_WEBHOOK_SECRET = SECRET;
    loggedMessages = [];

    for (const level of ['log', 'warn', 'error', 'debug'] as const) {
      jest
        .spyOn(Logger.prototype, level)
        .mockImplementation((message: unknown) => {
          loggedMessages.push(String(message));
        });
    }

    const module = await Test.createTestingModule({
      providers: [
        TeamInboxReviewDoneWebhookService,
        { provide: WorkspaceOrmManager, useValue: workspaceOrmManager },
        {
          provide: TeamInboxManualReviewHistoryService,
          useValue: historyService,
        },
      ],
    }).compile();

    service = module.get(TeamInboxReviewDoneWebhookService);
    loggedMessages = [];
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    delete process.env.FLOLABS_REVIEW_DONE_WEBHOOK_URL;
    delete process.env.FLOLABS_REVIEW_DONE_WEBHOOK_SECRET;
  });

  const notify = (messageThreadId: string) =>
    service.notifyDone({
      workspaceId: 'workspace-id',
      messageThreadId,
      doneAt: DONE_AT,
      doneBy: DONE_BY,
    });

  const requestAt = (callIndex: number) =>
    fetchMock.mock.calls[callIndex] as [
      string,
      RequestInit & { headers: Record<string, string>; body: string },
    ];

  // Runs the retry backoff instantly.
  const notifyWithRetries = async (messageThreadId: string) => {
    jest.useFakeTimers();

    const pending = notify(messageThreadId);

    await jest.runAllTimersAsync();

    return pending;
  };

  it.each([
    ['the URL is missing', 'FLOLABS_REVIEW_DONE_WEBHOOK_URL', undefined],
    ['the secret is missing', 'FLOLABS_REVIEW_DONE_WEBHOOK_SECRET', undefined],
    ['the URL is empty', 'FLOLABS_REVIEW_DONE_WEBHOOK_URL', '  '],
    ['the secret is empty', 'FLOLABS_REVIEW_DONE_WEBHOOK_SECRET', ''],
  ])(
    'sends and logs nothing when %s',
    async (_case, variableName, variableValue) => {
      if (variableValue === undefined) {
        delete process.env[variableName];
      } else {
        process.env[variableName] = variableValue;
      }

      await notify('ada-thread');

      expect(fetchMock).not.toHaveBeenCalled();
      expect(messageRepository.findOne).not.toHaveBeenCalled();
      expect(loggedMessages).toEqual([]);
    },
  );

  it('posts the applicant, done time and member name with the secret', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));

    await notify('ada-thread');

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, request] = requestAt(0);

    expect(url).toBe(WEBHOOK_URL);
    expect(request.method).toBe('POST');
    expect(request.headers).toEqual({
      'Content-Type': 'application/json',
      'X-FloLabs-Secret': SECRET,
    });
    expect(JSON.parse(request.body)).toEqual({
      applicantEmail: 'ada@example.com',
      doneAt: DONE_AT,
      doneBy: 'Nago Ali',
    });
    expect(request.signal).toBeInstanceOf(AbortSignal);
  });

  it('falls back to the member email when the member has no name', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));

    await service.notifyDone({
      workspaceId: 'workspace-id',
      messageThreadId: 'ada-thread',
      doneAt: DONE_AT,
      doneBy: { name: { firstName: '', lastName: ' ' }, userEmail: 'x@y.co' },
    });

    expect(JSON.parse(requestAt(0)[1].body).doneBy).toBe('x@y.co');
  });

  it('sends once for each done card that has an applicant', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    for (const threadId of [
      'ada-thread',
      'automation-thread',
      'grace-thread',
      'own-mailbox-thread',
      'unknown-thread',
    ]) {
      await notify(threadId);
    }

    expect(
      fetchMock.mock.calls.map(
        (_call, index) => JSON.parse(requestAt(index)[1].body).applicantEmail,
      ),
    ).toEqual(['ada@example.com', 'grace@example.com']);
  });

  it('retries a failed request with the same body, then stops', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response(null, { status: 502 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    await notifyWithRetries('ada-thread');

    expect(fetchMock).toHaveBeenCalledTimes(3);

    const bodies = fetchMock.mock.calls.map(
      (_call, index) => requestAt(index)[1].body,
    );

    expect(new Set(bodies).size).toBe(1);
    expect(JSON.parse(bodies[0]).doneAt).toBe(DONE_AT);
    expect(loggedMessages).toEqual([]);
  });

  it.each([
    ['a timeout', new DOMException('The operation timed out', 'TimeoutError')],
    ['an abort', new DOMException('This operation was aborted', 'AbortError')],
  ])('retries after %s', async (_case, error) => {
    fetchMock
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    await notifyWithRetries('ada-thread');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestAt(1)[1].body).toBe(requestAt(0)[1].body);
    expect(loggedMessages).toEqual([]);
  });

  it('refuses redirects so the secret never reaches another host', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));

    await notify('ada-thread');

    expect(requestAt(0)[1].redirect).toBe('error');
  });

  it('reuses the first doneAt for the same applicant within 15 s', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-06T09:30:00.000Z') });
    fetchMock.mockImplementation(
      async () => new Response(null, { status: 200 }),
    );

    const notifyAt = (messageThreadId: string, doneAt: string) =>
      service.notifyDone({
        workspaceId: 'workspace-id',
        messageThreadId,
        doneAt,
        doneBy: DONE_BY,
      });

    await notifyAt('ada-thread', '2026-12-06T09:30:00.000Z');
    jest.advanceTimersByTime(1_000);
    await notifyAt('ada-approval-thread', '2026-12-06T09:30:01.000Z');
    await notifyAt('grace-thread', '2026-12-06T09:30:01.000Z');
    jest.advanceTimersByTime(15_000);
    await notifyAt('ada-stuck-thread', '2026-12-06T09:30:16.000Z');

    expect(
      fetchMock.mock.calls.map((_call, index) => {
        const { applicantEmail, doneAt } = JSON.parse(requestAt(index)[1].body);

        return [applicantEmail, doneAt];
      }),
    ).toEqual([
      ['ada@example.com', '2026-12-06T09:30:00.000Z'],
      ['ada@example.com', '2026-12-06T09:30:00.000Z'],
      ['grace@example.com', '2026-12-06T09:30:01.000Z'],
      ['ada@example.com', '2026-12-06T09:30:16.000Z'],
    ]);
  });

  it('does not retry a refused secret', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));

    await notifyWithRetries('ada-thread');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(loggedMessages).toEqual([
      expect.stringContaining('n8n answered 403'),
    ]);
  });

  it('never rejects and never logs the secret when every attempt fails', async () => {
    fetchMock.mockRejectedValue(
      new TypeError(`fetch failed for ${WEBHOOK_URL} with ${SECRET}`),
    );

    await expect(notifyWithRetries('ada-thread')).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(loggedMessages).toHaveLength(1);
    expect(loggedMessages.join('\n')).not.toContain(SECRET);
    expect(loggedMessages.join('\n')).not.toContain(WEBHOOK_URL);
    expect(loggedMessages.join('\n')).not.toContain('X-FloLabs-Secret');
  });

  it('never rejects when the thread lookup fails', async () => {
    messageRepository.findOne.mockRejectedValueOnce(new Error('db down'));

    await expect(notify('ada-thread')).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
