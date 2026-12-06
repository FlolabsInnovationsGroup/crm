import { type GetMessagesService } from 'src/engine/core-modules/messaging/services/get-messages.service';
import { type TeamInboxClosedService } from 'src/engine/core-modules/messaging/services/team-inbox-closed.service';
import { type TeamInboxContactService } from 'src/engine/core-modules/messaging/services/team-inbox-contact.service';
import { type TeamInboxManualReviewService } from 'src/engine/core-modules/messaging/services/team-inbox-manual-review.service';
import { type TeamInboxReadStateService } from 'src/engine/core-modules/messaging/services/team-inbox-read-state.service';
import { type TeamInboxReviewDoneWebhookService } from 'src/engine/core-modules/messaging/services/team-inbox-review-done-webhook.service';
import { type TimelineMessagingService } from 'src/engine/core-modules/messaging/services/timeline-messaging.service';
import { TimelineMessagingResolver } from 'src/engine/core-modules/messaging/timeline-messaging.resolver';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { type UserService } from 'src/engine/core-modules/user/services/user.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type AccountsToReconnectService } from 'src/modules/connected-account/services/accounts-to-reconnect.service';

const FIRST_THREAD_ID = '11111111-1111-4111-8111-111111111111';
const SECOND_THREAD_ID = '22222222-2222-4222-8222-222222222222';
const DONE_AT = '2026-12-06T09:30:00.000Z';
const WORKSPACE_MEMBER = {
  id: 'member-id',
  name: { firstName: 'Nago', lastName: 'Ali' },
  userEmail: 'nago@flolabs.test',
};

describe('TimelineMessagingResolver.setManualReviewDone', () => {
  const userService = { loadWorkspaceMember: jest.fn() };
  const manualReviewService = { setDone: jest.fn() };
  const reviewDoneWebhookService = { notifyDone: jest.fn() };

  const user = { id: 'user-id' } as AuthContextUser;
  const workspace = { id: 'workspace-id' } as WorkspaceEntity;

  let resolver: TimelineMessagingResolver;

  beforeEach(() => {
    jest.clearAllMocks();
    userService.loadWorkspaceMember.mockResolvedValue(WORKSPACE_MEMBER);
    manualReviewService.setDone.mockImplementation(
      async ({ isDone }: { isDone: boolean }) => (isDone ? DONE_AT : null),
    );
    reviewDoneWebhookService.notifyDone.mockResolvedValue(undefined);

    // Built directly: the class guards need the whole auth stack under Nest.
    resolver = new TimelineMessagingResolver(
      {} as GetMessagesService,
      {} as TimelineMessagingService,
      userService as unknown as UserService,
      {} as AccountsToReconnectService,
      {} as TeamInboxReadStateService,
      manualReviewService as unknown as TeamInboxManualReviewService,
      {} as TeamInboxClosedService,
      {} as TeamInboxContactService,
      reviewDoneWebhookService as unknown as TeamInboxReviewDoneWebhookService,
    );
  });

  const setDone = (messageThreadId: string, isDone: boolean) =>
    resolver.setManualReviewDone(user, workspace, { messageThreadId, isDone });

  it('notifies n8n with the stored done time after a Done', async () => {
    expect(await setDone(FIRST_THREAD_ID, true)).toBe(true);

    expect(reviewDoneWebhookService.notifyDone).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      messageThreadId: FIRST_THREAD_ID,
      doneAt: DONE_AT,
      doneBy: WORKSPACE_MEMBER,
    });
  });

  it('notifies for every card of Mark all as done', async () => {
    await setDone(FIRST_THREAD_ID, true);
    await setDone(SECOND_THREAD_ID, true);

    expect(
      reviewDoneWebhookService.notifyDone.mock.calls.map(
        ([call]) => call.messageThreadId,
      ),
    ).toEqual([FIRST_THREAD_ID, SECOND_THREAD_ID]);
  });

  it('does not notify on undo', async () => {
    expect(await setDone(FIRST_THREAD_ID, false)).toBe(true);

    expect(reviewDoneWebhookService.notifyDone).not.toHaveBeenCalled();
  });

  it('does not wait for n8n before answering', async () => {
    reviewDoneWebhookService.notifyDone.mockReturnValue(new Promise(() => {}));

    expect(await setDone(FIRST_THREAD_ID, true)).toBe(true);
  });

  it('does not notify when the Done was not saved', async () => {
    manualReviewService.setDone.mockRejectedValueOnce(new Error('db down'));

    await expect(setDone(FIRST_THREAD_ID, true)).rejects.toThrow('db down');

    expect(reviewDoneWebhookService.notifyDone).not.toHaveBeenCalled();
  });
});
