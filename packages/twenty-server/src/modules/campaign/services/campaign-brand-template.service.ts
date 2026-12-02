import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { BRAND_TEMPLATE_NAME_PREFIX } from 'src/modules/campaign/constants/brand-template-body.constant';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import {
  type ListmonkTemplate,
  type ListmonkTemplateBody,
} from 'src/modules/campaign/types/listmonk-template.type';
import { buildBrandTemplateBody } from 'src/modules/campaign/utils/build-brand-template-body.util';
import { SendingBrandService } from 'src/modules/sending-domain/services/sending-brand.service';
import { type SendingBrand } from 'src/modules/sending-domain/types/sending-brand.type';

@Injectable()
export class CampaignBrandTemplateService {
  constructor(
    private readonly listmonkClientService: ListmonkClientService,
    private readonly sendingBrandService: SendingBrandService,
  ) {}

  // Null means the domain has no brand, so Listmonk's default template applies.
  async getTemplateIdForDomain(
    workspaceId: string,
    domain: string,
  ): Promise<number | null> {
    const brand = await this.sendingBrandService.getBrand(workspaceId, domain);

    return isDefined(brand) ? this.syncTemplate(workspaceId, brand) : null;
  }

  // Creates or updates the domain's template so it always carries the saved brand texts.
  async syncTemplate(
    workspaceId: string,
    brand: SendingBrand,
  ): Promise<number> {
    const name = `${BRAND_TEMPLATE_NAME_PREFIX}${brand.domain}`;
    const templates = await this.listmonkClientService.request<
      ListmonkTemplate[]
    >({ method: 'GET', path: '/api/templates?no_body=true' });
    const campaignTemplates = templates.filter(
      (template) => template.type === 'campaign',
    );
    // The stored id wins; the name finds the template again if brands.json lost it.
    const existingTemplate =
      campaignTemplates.find(
        (template) => template.id === brand.listmonkTemplateId,
      ) ?? campaignTemplates.find((template) => template.name === name);
    const body: ListmonkTemplateBody = {
      name,
      type: 'campaign',
      subject: '',
      body: buildBrandTemplateBody(brand),
    };

    const templateId = isDefined(existingTemplate)
      ? await this.updateTemplate(existingTemplate.id, body)
      : await this.createTemplate(body);

    if (templateId !== brand.listmonkTemplateId) {
      await this.sendingBrandService.saveListmonkTemplateId(
        workspaceId,
        brand.domain,
        templateId,
      );
    }

    return templateId;
  }

  private async createTemplate(body: ListmonkTemplateBody): Promise<number> {
    const template = await this.listmonkClientService.request<ListmonkTemplate>(
      { method: 'POST', path: '/api/templates', body },
    );

    return template.id;
  }

  private async updateTemplate(
    templateId: number,
    body: ListmonkTemplateBody,
  ): Promise<number> {
    await this.listmonkClientService.request({
      method: 'PUT',
      path: `/api/templates/${templateId}`,
      body,
    });

    return templateId;
  }
}
