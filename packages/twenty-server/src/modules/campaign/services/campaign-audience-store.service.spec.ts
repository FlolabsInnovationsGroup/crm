import { Logger } from '@nestjs/common';

import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CampaignAudienceStoreService } from 'src/modules/campaign/services/campaign-audience-store.service';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';

const VIEW_MAPPING = {
  listId: 4,
  source: 'crmView' as const,
  viewId: '20202020-0000-4000-8000-000000000002',
  viewName: 'Applied in November',
  createdAt: '2026-12-02T10:00:00.000Z',
  lastSyncedAt: null,
};

describe('CampaignAudienceStoreService', () => {
  let directory: string;
  let service: CampaignAudienceStoreService;

  const readAudiencesFile = async () =>
    JSON.parse(await readFile(join(directory, 'audiences.json'), 'utf8'));

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'campaign-audiences-'));
    process.env.FLOLABS_SENDING_DOMAINS_DIR = directory;
    process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID = WORKSPACE_ID;
    service = new CampaignAudienceStoreService();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    delete process.env.FLOLABS_SENDING_DOMAINS_DIR;
    delete process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID;
    await rm(directory, { recursive: true, force: true });
  });

  it('lists nothing before the file exists and refuses another workspace', async () => {
    await expect(service.listMappings(WORKSPACE_ID)).resolves.toEqual([]);
    await expect(service.listMappings('other')).resolves.toEqual([]);
    await expect(service.assertWritable(WORKSPACE_ID)).resolves.toBeUndefined();
    await expect(service.assertWritable('other')).rejects.toThrow('not set up');
    await expect(service.saveMapping('other', VIEW_MAPPING)).rejects.toThrow(
      'not set up',
    );
  });

  it('saves one mapping per list and marks a sync without touching the others', async () => {
    await service.saveMapping(WORKSPACE_ID, VIEW_MAPPING);
    await service.saveMapping(WORKSPACE_ID, {
      ...VIEW_MAPPING,
      listId: 5,
      source: 'csv',
      viewId: null,
      viewName: null,
    });
    await service.markSynced({
      workspaceId: WORKSPACE_ID,
      listId: 4,
      viewName: 'Applied this month',
      syncedAt: '2026-12-02T11:00:00.000Z',
    });

    expect(await readAudiencesFile()).toEqual([
      {
        ...VIEW_MAPPING,
        viewName: 'Applied this month',
        lastSyncedAt: '2026-12-02T11:00:00.000Z',
      },
      {
        ...VIEW_MAPPING,
        listId: 5,
        source: 'csv',
        viewId: null,
        viewName: null,
      },
    ]);
    await expect(service.getMapping(WORKSPACE_ID, 5)).resolves.toMatchObject({
      source: 'csv',
    });
    expect(await readdir(directory)).toEqual(['audiences.json']);
  });

  it('removes one mapping', async () => {
    await service.saveMapping(WORKSPACE_ID, VIEW_MAPPING);
    await service.saveMapping(WORKSPACE_ID, { ...VIEW_MAPPING, listId: 5 });
    await service.removeMapping(WORKSPACE_ID, 4);

    expect(await readAudiencesFile()).toEqual([{ ...VIEW_MAPPING, listId: 5 }]);
  });

  it('keeps every write when they run at the same time', async () => {
    await Promise.all(
      [1, 2, 3, 4, 5].map((listId) =>
        service.saveMapping(WORKSPACE_ID, { ...VIEW_MAPPING, listId }),
      ),
    );

    expect(
      (await readAudiencesFile()).map(
        ({ listId }: { listId: number }) => listId,
      ),
    ).toEqual([1, 2, 3, 4, 5]);
  });

  it('drops malformed entries on read', async () => {
    await writeFile(
      join(directory, 'audiences.json'),
      JSON.stringify([
        VIEW_MAPPING,
        { listId: 'x' },
        { ...VIEW_MAPPING, source: 'other' },
      ]),
    );

    await expect(service.listMappings(WORKSPACE_ID)).resolves.toEqual([
      VIEW_MAPPING,
    ]);
  });

  it('treats only a missing file as empty', async () => {
    await mkdir(join(directory, 'audiences.json'));
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    await expect(
      service.saveMapping(WORKSPACE_ID, VIEW_MAPPING),
    ).rejects.toMatchObject({ code: 'EISDIR' });
  });

  it('never overwrites a file it cannot parse, and warns on read', async () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    await writeFile(join(directory, 'audiences.json'), '{"not": "an array"}');

    await expect(service.listMappings(WORKSPACE_ID)).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Ignoring unreadable audiences.json'),
    );
    await expect(
      service.saveMapping(WORKSPACE_ID, VIEW_MAPPING),
    ).rejects.toThrow('not a JSON array');
    await expect(service.assertWritable(WORKSPACE_ID)).rejects.toThrow(
      'unreadable',
    );
    expect(await readFile(join(directory, 'audiences.json'), 'utf8')).toBe(
      '{"not": "an array"}',
    );
  });
});
