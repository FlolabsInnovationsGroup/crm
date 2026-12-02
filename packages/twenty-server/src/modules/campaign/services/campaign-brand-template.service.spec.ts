import { CampaignBrandTemplateService } from 'src/modules/campaign/services/campaign-brand-template.service';
import { type ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { type SendingBrandService } from 'src/modules/sending-domain/services/sending-brand.service';
import { type SendingBrand } from 'src/modules/sending-domain/types/sending-brand.type';

const WORKSPACE_ID = 'workspace-id';

const BRAND: SendingBrand = {
  domain: 'news.robocollective.ai',
  name: 'RoboCollective',
  footer: '1 Main St, Austin TX',
  defaultSenderEmail: null,
  defaultReplyTo: null,
  listmonkTemplateId: null,
};

describe('CampaignBrandTemplateService', () => {
  let request: jest.Mock;
  let getBrand: jest.Mock;
  let saveListmonkTemplateId: jest.Mock;
  let service: CampaignBrandTemplateService;

  beforeEach(() => {
    request = jest.fn();
    getBrand = jest.fn();
    saveListmonkTemplateId = jest.fn();
    service = new CampaignBrandTemplateService(
      { request } as unknown as ListmonkClientService,
      { getBrand, saveListmonkTemplateId } as unknown as SendingBrandService,
    );
  });

  it('returns null without calling Listmonk for a domain with no brand', async () => {
    getBrand.mockResolvedValueOnce(null);

    await expect(
      service.getTemplateIdForDomain(WORKSPACE_ID, 'news.flobrain.ai'),
    ).resolves.toBeNull();
    expect(request).not.toHaveBeenCalled();
  });

  it('creates the template on first use and keeps its id', async () => {
    getBrand.mockResolvedValueOnce(BRAND);
    request
      .mockResolvedValueOnce([
        { id: 1, name: 'Default', type: 'campaign', is_default: true },
      ])
      .mockResolvedValueOnce({ id: 9, name: 'x', type: 'campaign' });

    await expect(
      service.getTemplateIdForDomain(WORKSPACE_ID, BRAND.domain),
    ).resolves.toBe(9);
    expect(request).toHaveBeenLastCalledWith({
      method: 'POST',
      path: '/api/templates',
      body: expect.objectContaining({
        name: 'CRM brand: news.robocollective.ai',
        type: 'campaign',
        body: expect.stringContaining('RoboCollective'),
      }),
    });
    expect(saveListmonkTemplateId).toHaveBeenCalledWith(
      WORKSPACE_ID,
      BRAND.domain,
      9,
    );
  });

  it('updates the stored template instead of creating another', async () => {
    getBrand.mockResolvedValueOnce({ ...BRAND, listmonkTemplateId: 9 });
    request
      .mockResolvedValueOnce([
        {
          id: 9,
          name: 'CRM brand: an older domain',
          type: 'campaign',
          is_default: false,
        },
      ])
      .mockResolvedValueOnce(null);

    await expect(
      service.getTemplateIdForDomain(WORKSPACE_ID, BRAND.domain),
    ).resolves.toBe(9);
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'PUT', path: '/api/templates/9' }),
    );
    expect(saveListmonkTemplateId).not.toHaveBeenCalled();
  });

  it.each([
    ['renamed in Listmonk', { name: 'Newsletter', is_default: false }],
    [
      'made the default',
      { name: 'CRM brand: news.robocollective.ai', is_default: true },
    ],
  ])(
    'never overwrites a stored template that was %s',
    async (_case, storedTemplate) => {
      getBrand.mockResolvedValueOnce({ ...BRAND, listmonkTemplateId: 9 });
      request
        .mockResolvedValueOnce([{ id: 9, type: 'campaign', ...storedTemplate }])
        .mockResolvedValueOnce({ id: 10 });

      await expect(
        service.getTemplateIdForDomain(WORKSPACE_ID, BRAND.domain),
      ).resolves.toBe(10);
      expect(request).not.toHaveBeenCalledWith(
        expect.objectContaining({ method: 'PUT' }),
      );
      expect(request).toHaveBeenLastCalledWith(
        expect.objectContaining({ method: 'POST', path: '/api/templates' }),
      );
    },
  );

  it('finds the template by name when the stored id was deleted in Listmonk', async () => {
    getBrand.mockResolvedValueOnce({ ...BRAND, listmonkTemplateId: 4 });
    request
      .mockResolvedValueOnce([
        {
          id: 11,
          name: 'CRM brand: news.robocollective.ai',
          type: 'campaign',
          is_default: false,
        },
      ])
      .mockResolvedValueOnce(null);

    await expect(
      service.getTemplateIdForDomain(WORKSPACE_ID, BRAND.domain),
    ).resolves.toBe(11);
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'PUT', path: '/api/templates/11' }),
    );
    expect(saveListmonkTemplateId).toHaveBeenCalledWith(
      WORKSPACE_ID,
      BRAND.domain,
      11,
    );
  });
});
