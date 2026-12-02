import { Logger } from '@nestjs/common';

import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { CampaignBrandResolver } from 'src/modules/campaign/resolvers/campaign-brand.resolver';
import { type CampaignBrandTemplateService } from 'src/modules/campaign/services/campaign-brand-template.service';
import { type ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { type SendingBrandService } from 'src/modules/sending-domain/services/sending-brand.service';

const BRAND = {
  domain: 'news.robocollective.ai',
  name: 'RoboCollective',
  footer: '1 Main St, Austin TX',
  defaultSenderEmail: null,
  defaultReplyTo: null,
  listmonkTemplateId: null,
};

describe('CampaignBrandResolver', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the saved brand even when the Listmonk template sync fails', async () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const resolver = new CampaignBrandResolver(
      {
        saveBrand: jest.fn().mockResolvedValue(BRAND),
      } as unknown as SendingBrandService,
      {
        syncTemplate: jest
          .fn()
          .mockRejectedValue(new Error('campaign server unreachable')),
      } as unknown as CampaignBrandTemplateService,
      { isConfigured: () => true } as unknown as ListmonkClientService,
    );

    await expect(
      resolver.saveSendingBrand({ id: 'workspace-id' } as WorkspaceEntity, {
        domain: BRAND.domain,
        name: BRAND.name,
        footer: BRAND.footer,
      }),
    ).resolves.toEqual(BRAND);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('campaign server unreachable'),
    );
  });
});
