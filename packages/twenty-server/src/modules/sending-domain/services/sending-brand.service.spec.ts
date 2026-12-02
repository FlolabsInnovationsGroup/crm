import { Logger } from '@nestjs/common';

import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SendingBrandService } from 'src/modules/sending-domain/services/sending-brand.service';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';

const BRAND_INPUT = {
  domain: 'news.robocollective.ai',
  name: 'RoboCollective',
  footer: '1 Main St, Austin TX',
  defaultSenderEmail: 'hello@news.robocollective.ai',
  defaultReplyTo: 'team@robocollective.ai',
};

describe('SendingBrandService', () => {
  let directory: string;
  let service: SendingBrandService;

  const readBrandsFile = async () =>
    JSON.parse(await readFile(join(directory, 'brands.json'), 'utf8'));

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'sending-brands-'));
    process.env.FLOLABS_SENDING_DOMAINS_DIR = directory;
    process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID = WORKSPACE_ID;
    await writeFile(
      join(directory, 'server.json'),
      JSON.stringify({
        selector: 'lm1',
        ipv4: '128.140.4.151',
        fixedDomains: ['news.hephaestus.international'],
      }),
    );
    await writeFile(join(directory, 'domains.txt'), 'news.robocollective.ai\n');
    await writeFile(
      join(directory, 'senders.json'),
      JSON.stringify([
        {
          name: 'RoboCollective',
          email: 'hello@news.robocollective.ai',
          replyTo: 'team@robocollective.ai',
        },
      ]),
    );
    service = new SendingBrandService();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    delete process.env.FLOLABS_SENDING_DOMAINS_DIR;
    delete process.env.FLOLABS_SENDING_DOMAINS_WORKSPACE_ID;
    await rm(directory, { recursive: true, force: true });
  });

  it('lists nothing for another workspace', async () => {
    await expect(service.listBrands('other')).resolves.toEqual([]);
    await expect(service.saveBrand('other', BRAND_INPUT)).rejects.toThrow(
      'not set up',
    );
  });

  it('saves one brand per domain and keeps its template id', async () => {
    await service.saveBrand(WORKSPACE_ID, BRAND_INPUT);
    await service.saveListmonkTemplateId(
      WORKSPACE_ID,
      'news.robocollective.ai',
      12,
    );
    await service.saveBrand(WORKSPACE_ID, {
      ...BRAND_INPUT,
      name: 'Robo Collective',
    });

    expect(await readBrandsFile()).toEqual([
      { ...BRAND_INPUT, name: 'Robo Collective', listmonkTemplateId: 12 },
    ]);
    await expect(
      service.getBrand(WORKSPACE_ID, 'news.robocollective.ai'),
    ).resolves.toMatchObject({ name: 'Robo Collective' });
  });

  it('hides the brand of a removed domain and removes a brand', async () => {
    await service.saveBrand(WORKSPACE_ID, BRAND_INPUT);
    await writeFile(join(directory, 'domains.txt'), '');

    await expect(service.listBrands(WORKSPACE_ID)).resolves.toEqual([]);

    await writeFile(join(directory, 'domains.txt'), 'news.robocollective.ai\n');

    await expect(
      service.removeBrand(WORKSPACE_ID, 'news.robocollective.ai'),
    ).resolves.toBe(true);
    expect(await readBrandsFile()).toEqual([]);
  });

  it('never overwrites a brands file it cannot parse, and warns on read', async () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    await writeFile(join(directory, 'brands.json'), 'not json');

    await expect(service.listBrands(WORKSPACE_ID)).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Ignoring unreadable brands.json'),
    );
    await expect(
      service.saveBrand(WORKSPACE_ID, BRAND_INPUT),
    ).rejects.toThrow();
    expect(await readFile(join(directory, 'brands.json'), 'utf8')).toBe(
      'not json',
    );
  });

  it('never overwrites a brands file it cannot read', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    // A directory in its place fails with EISDIR rather than ENOENT.
    await mkdir(join(directory, 'brands.json'));

    await expect(service.saveBrand(WORKSPACE_ID, BRAND_INPUT)).rejects.toThrow(
      'EISDIR',
    );
    expect((await stat(join(directory, 'brands.json'))).isDirectory()).toBe(
      true,
    );
  });
});
