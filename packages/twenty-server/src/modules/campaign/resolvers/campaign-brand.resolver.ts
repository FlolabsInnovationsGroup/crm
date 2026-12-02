import { Logger, UseFilters, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';

import { CoreResolver } from 'src/engine/api/graphql/graphql-config/decorators/core-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AuthPrincipalGuard } from 'src/engine/guards/auth-principal.guard';
import { SettingsPermissionGuard } from 'src/engine/guards/settings-permission.guard';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/permissions/utils/permissions-graphql-api-exception.filter';
import { CampaignBrandTemplateService } from 'src/modules/campaign/services/campaign-brand-template.service';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { SaveSendingBrandInput } from 'src/modules/sending-domain/dtos/save-sending-brand.input';
import { SendingBrandDTO } from 'src/modules/sending-domain/dtos/sending-brand.dto';
import { SendingBrandService } from 'src/modules/sending-domain/services/sending-brand.service';

// Lives in the campaign module because saving a brand also updates its Listmonk template.
@UseGuards(
  AuthPrincipalGuard({
    userSession: {
      standard: true,
      impersonated: false,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  }),
  SettingsPermissionGuard(PermissionFlagType.WORKSPACE),
)
@CoreResolver(() => SendingBrandDTO)
@UseFilters(
  AuthGraphqlApiExceptionFilter,
  PermissionsGraphqlApiExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
)
export class CampaignBrandResolver {
  private readonly logger = new Logger(CampaignBrandResolver.name);

  constructor(
    private readonly sendingBrandService: SendingBrandService,
    private readonly campaignBrandTemplateService: CampaignBrandTemplateService,
    private readonly listmonkClientService: ListmonkClientService,
  ) {}

  @Query(() => [SendingBrandDTO])
  async getSendingBrands(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<SendingBrandDTO[]> {
    return this.sendingBrandService.listBrands(workspace.id);
  }

  @Mutation(() => SendingBrandDTO)
  async saveSendingBrand(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('input') input: SaveSendingBrandInput,
  ): Promise<SendingBrandDTO> {
    const brand = await this.sendingBrandService.saveBrand(workspace.id, input);

    if (this.listmonkClientService.isConfigured()) {
      // The brand is saved either way; creating a campaign syncs the template again.
      await this.campaignBrandTemplateService
        .syncTemplate(workspace.id, brand)
        .catch((error: unknown) =>
          this.logger.warn(
            `Listmonk template for ${brand.domain} not synced: ${error instanceof Error ? error.message : String(error)}`,
          ),
        );
    }

    return brand;
  }

  // Listmonk keeps the template, so campaigns already made with it are unchanged.
  @Mutation(() => Boolean)
  async removeSendingBrand(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('domain', { type: () => String }) domain: string,
  ): Promise<boolean> {
    return this.sendingBrandService.removeBrand(workspace.id, domain);
  }
}
