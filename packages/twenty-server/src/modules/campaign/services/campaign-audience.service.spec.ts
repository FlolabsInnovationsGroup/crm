import { Logger } from '@nestjs/common';

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import {
  type CampaignAudiencePeopleReader,
  type CampaignAudiencePeopleService,
  type CampaignAudiencePersonPage,
} from 'src/modules/campaign/services/campaign-audience-people.service';
import { CampaignAudienceStoreService } from 'src/modules/campaign/services/campaign-audience-store.service';
import { CampaignAudienceService } from 'src/modules/campaign/services/campaign-audience.service';
import { type ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { type ListmonkImportService } from 'src/modules/campaign/services/listmonk-import.service';
import { type ListmonkOptOutService } from 'src/modules/campaign/services/listmonk-opt-out.service';

const WORKSPACE_ID = 'workspace-id';
const VIEW_ID = '20202020-0000-4000-8000-000000000002';

const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
} as unknown as UserWorkspaceAuthContext;

const ADA = { email: 'ada@example.com', name: 'Ada Lovelace' };
const BOB = { email: 'bob@example.com', name: 'Bob' };
const BLOCKED = { email: 'blocked@example.com', name: 'Blocked' };

const buildReader = (
  pages: CampaignAudiencePersonPage[],
  overrides: Partial<CampaignAudiencePeopleReader> = {},
): CampaignAudiencePeopleReader => ({
  totalCount: pages.reduce((count, page) => count + page.members.length, 0),
  hasMorePages: pages.length > 1,
  firstPageValidCount: (pages[0]?.members ?? []).filter(Boolean).length,
  pages: (async function* () {
    yield* pages;
  })(),
  ...overrides,
});

const flushBackgroundWork = () =>
  new Promise((resolve) => setImmediate(resolve));

describe('CampaignAudienceService', () => {
  let directory: string;
  let listmonkLists: { id: number; name: string; subscriber_count: number }[];
  let request: jest.Mock;
  let importFile: jest.Mock;
  let assertNoOutsideImport: jest.Mock;
  let listOptedOutEmails: jest.Mock;
  let resolveView: jest.Mock;
  let openPeople: jest.Mock;
  let importedFiles: string[];
  let backgroundTasks: Promise<unknown>[];
  let service: CampaignAudienceService;

  const readMappings = async () =>
    JSON.parse(await readFile(join(directory, 'audiences.json'), 'utf8'));

  const waitForBackgroundWork = async () => {
    await Promise.allSettled(backgroundTasks);
    await flushBackgroundWork();
    await flushBackgroundWork();
  };

  const createListCalls = () =>
    request.mock.calls.filter(
      ([{ method, path }]) => method === 'POST' && path === '/api/lists',
    );

  beforeEach(async () => {
    jest.useRealTimers();
    directory = await mkdtemp(join(tmpdir(), 'campaign-audience-'));
    process.env.FLOLABS_SENDING_DOMAINS_DIR = directory;
    process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID = WORKSPACE_ID;
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    listmonkLists = [{ id: 3, name: 'Internal test', subscriber_count: 3 }];
    request = jest.fn(async ({ method, path, body }) => {
      if (method === 'GET' && path.startsWith('/api/lists?')) {
        return { results: listmonkLists };
      }
      if (method === 'GET' && path.startsWith('/api/lists/')) {
        const id = Number(path.split('/').pop());

        return listmonkLists.find((list) => list.id === id) ?? null;
      }
      if (method === 'POST' && path === '/api/lists') {
        const list = { id: 9, name: body.name, subscriber_count: 0 };

        listmonkLists = [...listmonkLists, list];

        return list;
      }
      if (method === 'DELETE' && path.startsWith('/api/lists/')) {
        const id = Number(path.split('/').pop());

        listmonkLists = listmonkLists.filter((list) => list.id !== id);

        return true;
      }
      throw new Error(`Unexpected ${method} ${path}`);
    });
    importedFiles = [];
    backgroundTasks = [];
    importFile = jest.fn(async ({ listId, file, onUpload }) => {
      onUpload();
      importedFiles.push(await file.text());
      listmonkLists = listmonkLists.map((list) =>
        list.id === listId ? { ...list, subscriber_count: 2 } : list,
      );

      return { importedCount: 2 };
    });
    assertNoOutsideImport = jest.fn().mockResolvedValue(undefined);
    listOptedOutEmails = jest.fn().mockResolvedValue(new Set([BLOCKED.email]));
    resolveView = jest.fn().mockResolvedValue({
      viewName: 'Applied in November',
      filter: {},
      queryRunnerContext: {},
    });
    openPeople = jest.fn();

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
      { listOptedOutEmails } as unknown as ListmonkOptOutService,
      new CampaignAudienceStoreService(),
      { resolveView, openPeople } as unknown as CampaignAudiencePeopleService,
    );
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    delete process.env.FLOLABS_SENDING_DOMAINS_DIR;
    delete process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID;
    await rm(directory, { recursive: true, force: true });
  });

  it('creates a private single opt-in list from a CSV and imports its valid rows, leaving out opted-out people', async () => {
    const audience = await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: {
        name: '  Spring applicants ',
        csv: 'email;name\nada@example.com;Ada\nADA@example.com;Ada\nbad;Bob\nbob@example.com;Bob\nBlocked@example.com;Blocked\n',
      },
    });

    expect(audience).toMatchObject({ id: 9, source: 'csv' });
    expect(createListCalls()[0][0].body).toEqual({
      name: 'Spring applicants',
      type: 'private',
      optin: 'single',
      tags: [],
    });

    await waitForBackgroundWork();

    expect(importedFiles).toEqual([
      'email,name\nada@example.com,Ada\nbob@example.com,Bob\n',
    ]);

    const listed = (await service.listAudiences(WORKSPACE_ID)).find(
      ({ id }) => id === 9,
    );

    expect(listed).toMatchObject({
      source: 'csv',
      lastSyncedAt: expect.any(String),
      sync: {
        status: 'finished',
        matchedCount: 5,
        queuedCount: 2,
        skippedCount: 2,
        optedOutCount: 1,
        importedCount: 2,
        listRemoved: false,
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

  it('lets only one of two concurrent creates with the same name through', async () => {
    let releaseFirst: () => void = () => undefined;

    assertNoOutsideImport.mockImplementationOnce(
      () => new Promise<void>((resolve) => (releaseFirst = resolve)),
    );

    const first = service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
    });

    await flushBackgroundWork();

    await expect(
      service.createFromCsv({
        workspaceId: WORKSPACE_ID,
        input: { name: 'APPLICANTS', csv: 'email\nbob@example.com\n' },
      }),
    ).rejects.toThrow('already used');

    releaseFirst();
    await expect(first).resolves.toMatchObject({ id: 9 });
    expect(createListCalls()).toHaveLength(1);
    await waitForBackgroundWork();
  });

  it('fills an audience from a People view, skipping invalid, duplicate and opted-out people', async () => {
    openPeople.mockResolvedValue(
      buildReader([
        { members: [ADA, null] },
        { members: [{ ...ADA, name: 'Ada L.' }, BOB, BLOCKED] },
      ]),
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
    expect(
      (await service.listAudiences(WORKSPACE_ID)).find(({ id }) => id === 9),
    ).toMatchObject({
      source: 'crmView',
      viewId: VIEW_ID,
      viewName: 'Applied in November',
      sync: {
        status: 'finished',
        matchedCount: 5,
        queuedCount: 2,
        skippedCount: 2,
        optedOutCount: 1,
      },
    });
  });

  it.each([
    [
      'an unavailable view',
      () =>
        resolveView.mockRejectedValueOnce(
          new CampaignAudienceSyncException('viewUnavailable'),
        ),
      'People view unavailable',
    ],
    [
      'a view over the limit',
      () =>
        openPeople.mockRejectedValueOnce(
          new CampaignAudienceSyncException('tooManyPeople', '120000'),
        ),
      'Too many people',
    ],
    [
      'a view that matches no one',
      () => openPeople.mockResolvedValueOnce(buildReader([])),
      'No one with a valid email',
    ],
    [
      'a single page without a valid email',
      () =>
        openPeople.mockResolvedValueOnce(buildReader([{ members: [null] }])),
      'No one with a valid email',
    ],
    [
      'a missing record permission',
      () => openPeople.mockRejectedValueOnce(new Error('Permission denied')),
      'Permission denied',
    ],
  ])(
    'refuses %s in the request, before creating a list',
    async (_description, arrange, message) => {
      arrange();

      await expect(
        service.createFromView({
          authContext: AUTH_CONTEXT,
          input: { name: 'Applicants', viewId: VIEW_ID },
        }),
      ).rejects.toThrow(message);
      expect(createListCalls()).toHaveLength(0);
    },
  );

  it('removes a list it created when the fill fails with nobody imported', async () => {
    importFile.mockRejectedValueOnce(
      new CampaignAudienceSyncException('importAlreadyRunning'),
    );

    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
    });
    await waitForBackgroundWork();

    expect(request).toHaveBeenCalledWith({
      method: 'DELETE',
      path: '/api/lists/9',
      ignoredErrorStatuses: [404],
    });
    expect(await readMappings()).toEqual([]);
    expect(
      (await service.listAudiences(WORKSPACE_ID)).find(({ id }) => id === 9),
    ).toMatchObject({
      name: 'Applicants',
      subscriberCount: 0,
      sync: {
        status: 'failed',
        errorCode: 'importAlreadyRunning',
        errorDetail: null,
        listRemoved: true,
      },
    });
  });

  it('removes the new list when everyone in it opted out', async () => {
    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'Applicants', csv: 'email\nblocked@example.com\n' },
    });
    await waitForBackgroundWork();

    expect(importFile).not.toHaveBeenCalled();
    expect(
      (await service.listAudiences(WORKSPACE_ID)).find(({ id }) => id === 9),
    ).toMatchObject({
      sync: { errorCode: 'everyoneOptedOut', listRemoved: true },
    });
  });

  it('keeps raw errors in the server log only', async () => {
    listOptedOutEmails.mockRejectedValueOnce(
      new Error('connect ECONNREFUSED 10.0.0.5:9000'),
    );

    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
    });
    await waitForBackgroundWork();

    expect(importFile).not.toHaveBeenCalled();
    expect(Logger.prototype.warn).toHaveBeenCalledWith(
      expect.stringContaining('ECONNREFUSED'),
    );
    expect(
      (await service.listAudiences(WORKSPACE_ID)).find(({ id }) => id === 9),
    ).toMatchObject({
      sync: { errorCode: 'unexpected', errorDetail: null },
    });
  });

  it('stops the fill and removes the unfilled list when the opt-out read fails', async () => {
    listOptedOutEmails.mockRejectedValueOnce(
      new CampaignAudienceSyncException(
        'optOutCheckNotAllowed',
        "The Listmonk API user's role lacks subscribers:get_all",
      ),
    );

    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
    });
    await waitForBackgroundWork();

    expect(importFile).not.toHaveBeenCalled();
    expect(await readMappings()).toEqual([]);
    expect(
      (await service.listAudiences(WORKSPACE_ID)).find(({ id }) => id === 9),
    ).toMatchObject({
      sync: {
        status: 'failed',
        errorCode: 'optOutCheckNotAllowed',
        errorDetail: null,
        listRemoved: true,
        fileSent: false,
      },
    });
  });

  it.each([
    [
      'the import fails',
      () =>
        importFile.mockImplementationOnce(async ({ onUpload }) => {
          onUpload();
          throw new CampaignAudienceSyncException('importFailed');
        }),
      'importFailed',
    ],
    [
      'the import times out',
      () =>
        importFile.mockImplementationOnce(async ({ onUpload }) => {
          onUpload();
          throw new CampaignAudienceSyncException('importTimedOut');
        }),
      'importTimedOut',
    ],
    [
      'saving the sync time fails',
      () =>
        importFile.mockImplementationOnce(async ({ onUpload }) => {
          onUpload();
          await writeFile(join(directory, 'audiences.json'), 'not json');

          return { importedCount: 1 };
        }),
      'unexpected',
    ],
  ])(
    'keeps a new list once its file was sent, when %s',
    async (_description, arrange, errorCode) => {
      arrange();

      await service.createFromCsv({
        workspaceId: WORKSPACE_ID,
        input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
      });
      await waitForBackgroundWork();

      expect(request).not.toHaveBeenCalledWith(
        expect.objectContaining({ method: 'DELETE' }),
      );
      expect(
        (await service.listAudiences(WORKSPACE_ID)).find(({ id }) => id === 9),
      ).toMatchObject({
        sync: {
          status: 'failed',
          errorCode,
          listRemoved: false,
          fileSent: true,
        },
      });
    },
  );

  it('reports whether audiences are still filling, for the campaign form', async () => {
    let finishImport: () => void = () => undefined;

    importFile.mockImplementationOnce(
      ({ onUpload }) =>
        new Promise((resolve) => {
          onUpload();
          finishImport = () => resolve({ importedCount: 1 });
        }),
    );

    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'Applicants', csv: 'email\nada@example.com\n' },
    });
    await flushBackgroundWork();

    expect(() => service.assertAudiencesReady([3, 9])).toThrow(
      'Audience still filling',
    );
    expect(() => service.assertAudiencesReady([3])).not.toThrow();

    finishImport();
    await waitForBackgroundWork();

    expect(() => service.assertAudiencesReady([9])).not.toThrow();
  });

  it('refreshes only CRM-view audiences and never removes a refreshed list', async () => {
    await service.createFromCsv({
      workspaceId: WORKSPACE_ID,
      input: { name: 'From a file', csv: 'email\nada@example.com\n' },
    });
    await waitForBackgroundWork();

    await expect(
      service.refreshFromView({ authContext: AUTH_CONTEXT, listId: 9 }),
    ).rejects.toThrow('not made from a CRM view');

    listmonkLists = listmonkLists.filter(({ id }) => id !== 9);
    openPeople.mockResolvedValueOnce(buildReader([{ members: [ADA] }]));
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
    openPeople.mockResolvedValueOnce(buildReader([{ members: [BOB] }]));
    importFile.mockRejectedValueOnce(
      new CampaignAudienceSyncException('importFailed'),
    );
    listmonkLists = listmonkLists.map((list) =>
      list.id === 9 ? { ...list, subscriber_count: 0 } : list,
    );

    const refreshed = await service.refreshFromView({
      authContext: AUTH_CONTEXT,
      listId: 9,
    });

    expect(refreshed).toMatchObject({ viewName: 'Applied in December' });
    await waitForBackgroundWork();
    expect(request).not.toHaveBeenCalledWith(
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(await readMappings()).toEqual([
      expect.objectContaining({ listId: 9, source: 'crmView' }),
    ]);
  });

  it('refuses to refresh an audience that is still filling', async () => {
    openPeople.mockResolvedValue(buildReader([{ members: [ADA] }]));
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
