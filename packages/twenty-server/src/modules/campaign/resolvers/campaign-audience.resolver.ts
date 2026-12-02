import { UseFilters, UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query } from '@nestjs/graphql';

import { msg } from '@lingui/core/macro';
import { PermissionFlagType } from 'twenty-shared/constants';

import { CoreResolver } from 'src/engine/api/graphql/graphql-config/decorators/core-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AuthPrincipalGuard } from 'src/engine/guards/auth-principal.guard';
import { SettingsPermissionGuard } from 'src/engine/guards/settings-permission.guard';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/permissions/utils/permissions-graphql-api-exception.filter';
import { CampaignAudienceDetailsDTO } from 'src/modules/campaign/dtos/campaign-audience-details.dto';
import { CampaignAudienceViewDTO } from 'src/modules/campaign/dtos/campaign-audience-view.dto';
import { CreateCampaignAudienceFromCsvInput } from 'src/modules/campaign/dtos/create-campaign-audience-from-csv.input';
import { CreateCampaignAudienceFromViewInput } from 'src/modules/campaign/dtos/create-campaign-audience-from-view.input';
import { CampaignAudienceService } from 'src/modules/campaign/services/campaign-audience.service';

// Same access as CampaignResolver: audiences decide who campaigns reach.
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
@CoreResolver(() => CampaignAudienceDetailsDTO)
@UseFilters(
  AuthGraphqlApiExceptionFilter,
  PermissionsGraphqlApiExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
)
export class CampaignAudienceResolver {
  constructor(
    private readonly campaignAudienceService: CampaignAudienceService,
  ) {}

  @Query(() => [CampaignAudienceDetailsDTO])
  async getCampaignAudiences(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<CampaignAudienceDetailsDTO[]> {
    return this.campaignAudienceService.listAudiences(workspace.id);
  }

  @Query(() => [CampaignAudienceViewDTO])
  async getCampaignAudienceViews(): Promise<CampaignAudienceViewDTO[]> {
    return this.campaignAudienceService.listPeopleViews(
      this.getUserAuthContext(),
    );
  }

  @Mutation(() => CampaignAudienceDetailsDTO)
  async createCampaignAudienceFromView(
    @Args('input') input: CreateCampaignAudienceFromViewInput,
  ): Promise<CampaignAudienceDetailsDTO> {
    return this.campaignAudienceService.createFromView({
      authContext: this.getUserAuthContext(),
      input,
    });
  }

  @Mutation(() => CampaignAudienceDetailsDTO)
  async createCampaignAudienceFromCsv(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('input') input: CreateCampaignAudienceFromCsvInput,
  ): Promise<CampaignAudienceDetailsDTO> {
    return this.campaignAudienceService.createFromCsv({
      workspaceId: workspace.id,
      input,
    });
  }

  @Mutation(() => CampaignAudienceDetailsDTO)
  async refreshCampaignAudience(
    @Args('listId', { type: () => Int }) listId: number,
  ): Promise<CampaignAudienceDetailsDTO> {
    return this.campaignAudienceService.refreshFromView({
      authContext: this.getUserAuthContext(),
      listId,
    });
  }

  // People are read with the requester's own record permissions.
  private getUserAuthContext(): UserWorkspaceAuthContext {
    const authContext = getWorkspaceAuthContext();

    if (!isUserAuthContext(authContext)) {
      throw new UserInputError('A signed-in user is required', {
        userFriendlyMessage: msg`Sign in as a workspace member to manage audiences.`,
      });
    }

    return authContext;
  }
}
