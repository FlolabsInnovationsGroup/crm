import { Logger } from '@nestjs/common';

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import {
  type CampaignAudiencePeopleService,
  type CampaignAudiencePersonPage,
} from 'src/modules/campaign/services/campaign-audience-people.service';
import { CampaignAudienceStoreService } from 'src/modules/campaign/services/campaign-audience-store.service';
import { CampaignAudienceService } from 'src/modules/campaign/services/campaign-audience.service';
import { type ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { type ListmonkImportService } from 'src/modules/campaign/services/listmonk-import.service';

const WORKSPACE_ID = 'workspace-id';
const VIEW_ID = '20202020-0000-4000-8000-000000000002';

const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
} as unknown as UserWorkspaceAuthContext;

const flushBackgroundWork = () =>
  new Promise((resolve) => setImmediate(resolve));

describe('CampaignAudienceService', () => {
  let directory: string;
  let request: jest.Mock;
  let importFile: jest.Mock;
  let assertNoOutsideImport: jest.Mock;
  let resolveView: jest.Mock;
  let readPeople: jest.Mock;
  let importedFiles: string[];
  let backgroundTasks: Promise<unknown>[];
  let service: CampaignAudienceService;

  const mockListmonkLists = (lists: { id: number; name: string }[]) => {
    request.mockImplementation(async ({ method, path, body }) => {
      if (method === 'GET' && path.startsWith('/api/lists?')) {
        return {
          results: lists.map((list) => ({ ...list, subscriber_count: 3 })),
        };
      }
      if (method === 'GET' && path.startsWith('/api/lists/')) {
        return { id: 9, name: 'Applicants', subscriber_count: 3 };
      }
      if (method === 'POST' && path === '/api/lists') {
        return { id: 9, name: body.name, subscriber_count: 0 };
      }
      throw new Error(`Unexpected ${method} ${path}`);
    });
  };

  const waitForBackgroundWork = async () => {
    await Promise.allSettled(backgroundTasks);
    await flushBackgroundWork();
  };

  beforeEach(async () => {
    jest.useRealTimers();
    directory = await mkdtemp(join(tmpdir(), 'campaign-audience-'));
    process.env.FLOLABS_SENDING_DOMAINS_DIR = directory;
    process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID = WORKSPACE_ID;
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    request = jest.fn();
    importedFiles = [];
    backgroundTasks = [];
    importFile = jest.fn(async ({ filePath }) => {
      importedFiles.push(await readFile(filePath, 'utf8'));

      return { name: 'file.csv', total: 2, imported: 2, status: 'finished' };
    });
    assertNoOutsideImport = jest.fn().mockResolvedValue(undefined);
    resolveView = jest.fn().mockResolvedValue({
      viewName: 'Applied in November',
      filter: {},
      queryRunnerContext: {},
    });
    readPeople = jest.fn();
    mockListmonkLists([{ id: 3, name: 'Internal test' }]);

    service = new CampaignAudienceService(
      { isConfigured: () => true, request } as unknown as ListmonkClientService,
      {
        assertNoOutsideImport,
        importFile,
        enqueue: (task: () => Promise<unknown>) => {
          const run = task();

          backgroundTasks.push(run);

          return run;
        },
      } as unknown as ListmonkImportService,
      new CampaignAudienceStoreService(),
      { resolveView, readPeople } as unknown as CampaignAudiencePeopleService,
    );
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    delete process.env.FLOLABS_SENDING_DOMAINS_DIR;
    delete process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID;
    await rm(directory, { recursive: true, force: true });
  });

  it('creates a private single opt-in list from a CSV and imports its valid rows', async () => {
    const audience = await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: {
        name: '  Spring applicants ',
        csv: 'email;name\nada@example.com;Ada\nADA@example.com;Ada\nbad;Bob\nbob@example.com;Bob\n',
      },
    });

    expect(audience).toMatchObject({ id: 9, source: 'csv' });
    expect(request).toHaveBeenCalledWith({
      method: 'POST',
      path: '/api/lists',
      body: {
        name: 'Spring applicants',
        type: 'private',
        optin: 'single',
        tags: [],
      },
    });

    await waitForBackgroundWork();

    expect(importedFiles).toEqual([
      'email,name\nada@example.com,Ada\nbob@example.com,Bob\n',
    ]);
    expect(importFile).toHaveBeenCalledWith(
      expect.objectContaining({ listId: 9 }),
    );

    mockListmonkLists([{ id: 9, name: 'Spring applicants' }]);

    const [listed] = await service.listAudiences(WORKSPACE_ID);

    expect(listed).toMatchObject({
      id: 9,
      source: 'csv',
      lastSyncedAt: expect.any(String),
      sync: {
        status: 'finished',
        matchedCount: 4,
        queuedCount: 2,
        skippedCount: 2,
        importedCount: 2,
      },
    });
  });

  it.each([
    ['name\nAda\n', 'no email column'],
    ['email\nnot-an-email\n', 'No valid email'],
  ])('refuses the CSV %p before creating a list', async (csv, message) => {
    await expect(
      service.createFromCsv({
        workspaceId: WORKSPACE_ID,
        input: { name: 'Applicants', csv },
      }),
    ).rejects.toThrow(message);
    expect(request).not.toHaveBeenCalled();
  });

  it('refuses a name already used by a list, and another workspace', async () => {
    await expect(
      service.createFromCsv({
        workspaceId: WORKSPACE_ID,
        input: { name: 'internal TEST', csv: 'email\nada@example.com\n' },
      }),
    ).rejects.toThrow('already used');
    await expect(
      service.createFromCsv({
        workspaceId: 'other',
        input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
      }),
    ).rejects.toThrow('not set up');
  });

  it('fills an audience from a People view, skipping people without a usable email', async () => {
    readPeople.mockImplementation(
      async function* (): AsyncGenerator<CampaignAudiencePersonPage> {
        yield {
          totalCount: 4,
          members: [{ email: 'ada@example.com', name: 'Ada Lovelace' }, null],
        };
        yield {
          totalCount: 4,
          members: [
            { email: 'ada@example.com', name: 'Ada L.' },
            { email: 'bob@example.com', name: 'Bob' },
          ],
        };
      },
    );

    await service.createFromView({
      authContext: AUTH_CONTEXT,
      input: { name: 'November applicants', viewId: VIEW_ID },
    });
    await waitForBackgroundWork();

    expect(resolveView).toHaveBeenCalledWith({
      authContext: AUTH_CONTEXT,
      viewId: VIEW_ID,
    });
    expect(importedFiles).toEqual([
      'email,name\nada@example.com,Ada Lovelace\nbob@example.com,Bob\n',
    ]);

    mockListmonkLists([{ id: 9, name: 'November applicants' }]);

    await expect(service.listAudiences(WORKSPACE_ID)).resolves.toMatchObject([
      {
        source: 'crmView',
        viewId: VIEW_ID,
        viewName: 'Applied in November',
        sync: {
          status: 'finished',
          matchedCount: 4,
          queuedCount: 2,
          skippedCount: 2,
        },
      },
    ]);
  });

  it('checks the view and the import slot before creating the list', async () => {
    resolveView.mockRejectedValueOnce(
      new CampaignAudienceSyncException('viewUnavailable'),
    );

    await expect(
      service.createFromView({
        authContext: AUTH_CONTEXT,
        input: { name: 'Applicants', viewId: VIEW_ID },
      }),
    ).rejects.toThrow('People view unavailable');
    expect(request).not.toHaveBeenCalled();
  });

  it('refreshes only CRM-view audiences, with the view as it is now', async () => {
    readPeople.mockImplementation(async function* () {
      yield {
        totalCount: 1,
        members: [{ email: 'ada@example.com', name: 'Ada' }],
      };
    });
    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'From a file', csv: 'email\nada@example.com\n' },
    });
    await waitForBackgroundWork();

    await expect(
      service.refreshFromView({ authContext: AUTH_CONTEXT, listId: 9 }),
    ).rejects.toThrow('not made from a CRM view');

    await service.createFromView({
      authContext: AUTH_CONTEXT,
      input: { name: 'Applicants', viewId: VIEW_ID },
    });
    await waitForBackgroundWork();
    resolveView.mockResolvedValueOnce({
      viewName: 'Applied in December',
      filter: {},
      queryRunnerContext: {},
    });

    const refreshed = await service.refreshFromView({
      authContext: AUTH_CONTEXT,
      listId: 9,
    });

    expect(refreshed).toMatchObject({ viewName: 'Applied in December' });
    await waitForBackgroundWork();
    expect(importFile).toHaveBeenCalledTimes(3);
    expect(assertNoOutsideImport).toHaveBeenCalledTimes(3);
  });

  it('refuses to refresh an audience that is still filling', async () => {
    readPeople.mockImplementation(async function* () {
      yield {
        totalCount: 1,
        members: [{ email: 'ada@example.com', name: 'Ada' }],
      };
    });
    importFile.mockImplementationOnce(() => new Promise(() => undefined));

    await service.createFromView({
      authContext: AUTH_CONTEXT,
      input: { name: 'Applicants', viewId: VIEW_ID },
    });
    await flushBackgroundWork();

    await expect(
      service.refreshFromView({ authContext: AUTH_CONTEXT, listId: 9 }),
    ).rejects.toThrow('already updating');
  });

  it('records why a fill failed', async () => {
    importFile.mockRejectedValueOnce(
      new CampaignAudienceSyncException('importAlreadyRunning'),
    );

    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
    });
    await waitForBackgroundWork();
    mockListmonkLists([{ id: 9, name: 'Applicants' }]);

    await expect(service.listAudiences(WORKSPACE_ID)).resolves.toMatchObject([
      {
        lastSyncedAt: null,
        sync: { status: 'failed', errorCode: 'importAlreadyRunning' },
      },
    ]);
  });

  it('creates no list while audiences.json is unreadable', async () => {
    await writeFile(join(directory, 'audiences.json'), 'not json');

    await expect(
      service.createFromCsv({
        workspaceId: WORKSPACE_ID,
        input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
      }),
    ).rejects.toThrow('unreadable');
    expect(request).not.toHaveBeenCalled();
  });

  it('labels lists made in Listmonk', async () => {
    await expect(service.listAudiences(WORKSPACE_ID)).resolves.toEqual([
      {
        id: 3,
        name: 'Internal test',
        subscriberCount: 3,
        source: 'listmonk',
        viewId: null,
        viewName: null,
        lastSyncedAt: null,
        sync: null,
      },
    ]);
  });
});
