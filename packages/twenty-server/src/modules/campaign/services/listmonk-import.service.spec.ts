import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import { type ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { ListmonkImportService } from 'src/modules/campaign/services/listmonk-import.service';
import { type ListmonkImportStatusValue } from 'src/modules/campaign/types/listmonk-import.type';

const status = (value: ListmonkImportStatusValue, imported = 0) => ({
  name: 'crm-audience-7.csv',
  total: 2,
  imported,
  status: value,
});

describe('ListmonkImportService', () => {
  let directory: string;
  let filePath: string;
  let request: jest.Mock;
  let service: ListmonkImportService;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'listmonk-import-'));
    filePath = join(directory, 'audience.csv');
    await writeFile(filePath, 'email,name\nada@example.com,Ada\n');
    request = jest.fn();
    service = new ListmonkImportService({
      request,
    } as unknown as ListmonkClientService);
  });

  afterEach(async () => {
    jest.useRealTimers();
    await rm(directory, { recursive: true, force: true });
  });

  it('posts the file as multipart and polls until Listmonk finishes', async () => {
    jest.useFakeTimers();
    request
      .mockResolvedValueOnce(status('finished'))
      .mockResolvedValueOnce(status('importing'))
      .mockResolvedValueOnce(status('importing', 1))
      .mockResolvedValueOnce(status('finished', 2));
    const onProgress = jest.fn();

    const run = service.importFile({ listId: 7, filePath, onProgress });

    await jest.advanceTimersByTimeAsync(2_000);

    await expect(run).resolves.toMatchObject({ imported: 2 });

    const [, post] = request.mock.calls;
    const form: FormData = post[0].body;

    expect(post[0]).toMatchObject({
      method: 'POST',
      path: '/api/import/subscribers',
      timeoutInMilliseconds: 120_000,
    });
    expect(JSON.parse(String(form.get('params')))).toMatchObject({
      lists: [7],
      overwrite: false,
    });
    expect(await (form.get('file') as File).text()).toBe(
      'email,name\nada@example.com,Ada\n',
    );
    expect(onProgress).toHaveBeenLastCalledWith(status('finished', 2));
  });

  it('refuses to start next to a running import', async () => {
    request.mockResolvedValueOnce(status('importing'));

    await expect(
      service.importFile({ listId: 7, filePath, onProgress: jest.fn() }),
    ).rejects.toMatchObject({ code: 'importAlreadyRunning' });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('turns Listmonk refusing a second import into a clear error', async () => {
    request
      .mockResolvedValueOnce(status('none'))
      .mockRejectedValueOnce(
        new Error(
          'Campaign server: An import is already running. Wait for it to finish or stop it before trying again.',
        ),
      );

    await expect(
      service.importFile({ listId: 7, filePath, onProgress: jest.fn() }),
    ).rejects.toEqual(
      new CampaignAudienceSyncException('importAlreadyRunning'),
    );
  });

  it('reports the last log line when the import fails', async () => {
    request
      .mockResolvedValueOnce(status('none'))
      .mockResolvedValueOnce(status('importing'))
      .mockResolvedValueOnce(status('failed'))
      .mockResolvedValueOnce('processing\nerror: invalid CSV\n');

    await expect(
      service.importFile({ listId: 7, filePath, onProgress: jest.fn() }),
    ).rejects.toMatchObject({
      code: 'importFailed',
      detail: 'error: invalid CSV',
    });
  });

  it('checks for an outside import only when its own queue is idle', async () => {
    request.mockResolvedValue(status('importing'));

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
