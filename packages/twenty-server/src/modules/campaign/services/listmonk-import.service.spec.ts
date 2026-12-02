import { Logger } from '@nestjs/common';

import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import { type ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { ListmonkImportService } from 'src/modules/campaign/services/listmonk-import.service';
import { type ListmonkImportStatusValue } from 'src/modules/campaign/types/listmonk-import.type';

const OUR_FILE = 'crm-audience-7.csv';

const status = (
  value: ListmonkImportStatusValue,
  imported = 0,
  name = OUR_FILE,
) => ({ name, total: 2, imported, status: value });

describe('ListmonkImportService', () => {
  let statuses: ReturnType<typeof status>[];
  let listCounts: number[];
  let request: jest.Mock;
  let warn: jest.SpyInstance;
  let service: ListmonkImportService;

  const file = new Blob(['email,name\nada@example.com,Ada\n'], {
    type: 'text/csv',
  });

  beforeEach(() => {
    statuses = [];
    listCounts = [];
    warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    request = jest.fn(async ({ method, path }) => {
      if (method === 'GET' && path === '/api/import/subscribers') {
        return statuses.shift() ?? status('none');
      }
      if (method === 'GET' && path === '/api/import/subscribers/logs') {
        return 'processing\nerror: bad row for ada@example.com\n';
      }
      if (method === 'GET' && path === '/api/lists/7') {
        return {
          id: 7,
          name: 'Applicants',
          subscriber_count: listCounts.shift() ?? 0,
        };
      }
      if (method === 'POST' && path === '/api/import/subscribers') {
        return status('importing');
      }
      throw new Error(`Unexpected ${method} ${path}`);
    });
    service = new ListmonkImportService({
      request,
    } as unknown as ListmonkClientService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('uploads the in-memory file as multipart and polls its own import until it finishes', async () => {
    jest.useFakeTimers();
    statuses = [
      status('finished', 5, 'crm-audience-3.csv'),
      status('importing', 1),
      status('finished', 2),
    ];
    const onProgress = jest.fn();
    const onUpload = jest.fn(() =>
      expect(request.mock.calls.some(([call]) => call.method === 'POST')).toBe(
        false,
      ),
    );

    const run = service.importFile({ listId: 7, file, onUpload, onProgress });

    await jest.advanceTimersByTimeAsync(2_000);

    await expect(run).resolves.toEqual({ importedCount: 2 });

    const post = request.mock.calls.find(([call]) => call.method === 'POST')[0];
    const form: FormData = post.body;

    expect(post).toMatchObject({
      path: '/api/import/subscribers',
      timeoutInMilliseconds: 120_000,
    });
    expect(JSON.parse(String(form.get('params')))).toMatchObject({
      lists: [7],
      overwrite: false,
    });
    expect((form.get('file') as File).name).toBe(OUR_FILE);
    expect(await (form.get('file') as File).text()).toBe(
      'email,name\nada@example.com,Ada\n',
    );
    expect(onProgress).toHaveBeenCalledWith(1);
    expect(onUpload).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['another file', status('importing', 0, 'someone-else.csv')],
    ['a reset status', status('none', 0, '')],
  ])(
    'treats %s after the upload as our import ending, confirmed by the list count',
    async (_description, statusAfterUpload) => {
      statuses = [status('none', 0, ''), statusAfterUpload];
      listCounts = [0, 2];

      await expect(
        service.importFile({
          listId: 7,
          file,
          onUpload: jest.fn(),
          onProgress: jest.fn(),
        }),
      ).resolves.toEqual({ importedCount: 2 });
    },
  );

  it('fails when the list is still empty after our import ended', async () => {
    statuses = [status('none', 0, ''), status('none', 0, '')];
    listCounts = [0, 0];

    await expect(
      service.importFile({
        listId: 7,
        file,
        onUpload: jest.fn(),
        onProgress: jest.fn(),
      }),
    ).rejects.toMatchObject({ code: 'importFailed' });
  });

  it('refuses to start next to a running import', async () => {
    statuses = [status('importing', 0, 'someone-else.csv')];
    const onUpload = jest.fn();

    await expect(
      service.importFile({ listId: 7, file, onUpload, onProgress: jest.fn() }),
    ).rejects.toMatchObject({ code: 'importAlreadyRunning' });
    expect(request).toHaveBeenCalledTimes(1);
    expect(onUpload).not.toHaveBeenCalled();
  });

  it('turns Listmonk refusing a second import into a clear error', async () => {
    request.mockImplementationOnce(async () => status('none', 0, ''));
    request.mockImplementationOnce(async () => ({ subscriber_count: 0 }));
    request.mockImplementationOnce(async () => {
      throw new Error(
        'Campaign server: An import is already running. Wait for it to finish or stop it before trying again.',
      );
    });

    await expect(
      service.importFile({
        listId: 7,
        file,
        onUpload: jest.fn(),
        onProgress: jest.fn(),
      }),
    ).rejects.toEqual(
      new CampaignAudienceSyncException('importAlreadyRunning'),
    );
  });

  it('keeps Listmonk log lines in the server log when our import fails', async () => {
    statuses = [status('none', 0, ''), status('failed')];

    await expect(
      service.importFile({
        listId: 7,
        file,
        onUpload: jest.fn(),
        onProgress: jest.fn(),
      }),
    ).rejects.toEqual(new CampaignAudienceSyncException('importFailed'));
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('error: bad row for ada@example.com'),
    );
  });

  it('checks for an outside import only when its own queue is idle', async () => {
    statuses = [status('importing', 0, 'someone-else.csv')];

    await expect(service.assertNoOutsideImport()).rejects.toThrow(
      'already running',
    );

    let finishTask: () => void = () => undefined;
    const task = service.enqueue(
      () => new Promise<void>((resolve) => (finishTask = resolve)),
    );

    await expect(service.assertNoOutsideImport()).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledTimes(1);

    finishTask();
    await task;
  });

  it('runs queued tasks one after another', async () => {
    const order: string[] = [];
    let finishFirst: () => void = () => undefined;

    const first = service.enqueue(async () => {
      order.push('first started');
      await new Promise<void>((resolve) => (finishFirst = resolve));
      order.push('first finished');
    });
    const second = service.enqueue(async () => {
      order.push('second started');
    });

    await Promise.resolve();
    finishFirst();
    await Promise.all([first, second]);

    expect(order).toEqual([
      'first started',
      'first finished',
      'second started',
    ]);
  });
});
