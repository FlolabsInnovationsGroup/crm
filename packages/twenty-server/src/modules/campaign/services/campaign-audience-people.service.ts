import { Injectable } from '@nestjs/common';

import {
  buildObjectMetadataLabelPlaceholderValues,
  interpolateMessagePlaceholders,
} from 'twenty-shared/i18n';
import {
  type PartialFieldMetadataItem,
  type RecordGqlOperationFilter,
  ViewType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { type CommonBaseQueryRunnerContext } from 'src/engine/api/common/types/common-base-query-runner-context.type';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { ViewException } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import { type CampaignAudienceMember } from 'src/modules/campaign/types/campaign-audience-sync.type';
import { buildAudiencePersonFilter } from 'src/modules/campaign/utils/build-audience-person-filter.util';
import { mapPersonToAudienceMember } from 'src/modules/campaign/utils/map-person-to-audience-member.util';

const PERSON_OBJECT_NAME = 'person';

const AUDIENCE_VIEW_TYPES = [
  ViewType.TABLE,
  ViewType.KANBAN,
  ViewType.CALENDAR,
  ViewType.LIST,
];

export type CampaignAudiencePersonQuery = {
  viewName: string;
  filter: RecordGqlOperationFilter;
  queryRunnerContext: CommonBaseQueryRunnerContext;
};

export type CampaignAudiencePersonPage = {
  // Null for a person without a valid primary email.
  members: (CampaignAudienceMember | null)[];
  totalCount: number;
};

// Resolves a saved People view with the same shared filter logic the People
// page and the AI view tools use, and reads it as the requesting user.
@Injectable()
export class CampaignAudiencePeopleService {
  constructor(
    private readonly viewQueryParamsService: ViewQueryParamsService,
    private readonly viewService: ViewService,
    private readonly commonApiContextBuilderService: CommonApiContextBuilderService,
    private readonly commonFindManyQueryRunnerService: CommonFindManyQueryRunnerService,
  ) {}

  async listPeopleViews(
    authContext: UserWorkspaceAuthContext,
  ): Promise<{ id: string; name: string }[]> {
    const { flatObjectMetadata } =
      await this.commonApiContextBuilderService.build({
        authContext,
        objectName: PERSON_OBJECT_NAME,
      });
    const views = await this.viewService.findByObjectMetadataId(
      authContext.workspace.id,
      flatObjectMetadata.id,
      authContext.userWorkspaceId,
      AUDIENCE_VIEW_TYPES,
    );
    const placeholderValues =
      buildObjectMetadataLabelPlaceholderValues(flatObjectMetadata);

    return views.map((view) => ({
      id: view.id,
      name: interpolateMessagePlaceholders(view.name, placeholderValues),
    }));
  }

  async resolveView({
    authContext,
    viewId,
  }: {
    authContext: UserWorkspaceAuthContext;
    viewId: string;
  }): Promise<CampaignAudiencePersonQuery> {
    const workspaceId = authContext.workspace.id;
    let viewQueryParams: Awaited<
      ReturnType<ViewQueryParamsService['resolveViewToQueryParams']>
    >;

    try {
      viewQueryParams =
        await this.viewQueryParamsService.resolveViewToQueryParams({
          viewId,
          workspaceId,
          currentWorkspaceMemberId: authContext.workspaceMemberId,
          currentUserWorkspaceId: authContext.userWorkspaceId,
        });
    } catch (error) {
      if (error instanceof ViewException) {
        throw new CampaignAudienceSyncException('viewUnavailable');
      }

      throw error;
    }

    if (viewQueryParams.objectNameSingular !== PERSON_OBJECT_NAME) {
      throw new CampaignAudienceSyncException('viewUnavailable');
    }

    const [
      view,
      { queryRunnerContext, flatObjectMetadata, objectsPermissions },
    ] = await Promise.all([
      this.viewService.findByIdWithRelations(viewId, workspaceId),
      this.commonApiContextBuilderService.build({
        authContext,
        objectName: PERSON_OBJECT_NAME,
      }),
    ]);
    const restrictedFields =
      objectsPermissions[flatObjectMetadata.id]?.restrictedFields ?? {};
    const readableFields: PartialFieldMetadataItem[] =
      findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: queryRunnerContext.flatFieldMetadataMaps,
        flatEntityIds: flatObjectMetadata.fieldIds,
      })
        .filter(
          (field) =>
            field.isActive && restrictedFields[field.id]?.canRead !== false,
        )
        .map((field) => ({
          id: field.id,
          name: field.name,
          type: field.type,
          label: field.label,
          options: field.options?.map((option) => ({
            id: option.id ?? option.value,
            label: option.label,
            position: option.position,
            value: option.value,
          })),
        }));

    return {
      viewName: interpolateMessagePlaceholders(
        viewQueryParams.viewName,
        buildObjectMetadataLabelPlaceholderValues(flatObjectMetadata),
      ),
      filter: buildAudiencePersonFilter({
        viewFilter: viewQueryParams.filter,
        anyFieldFilterValue: view?.anyFieldFilterValue,
        fields: readableFields,
      }),
      queryRunnerContext,
    };
  }

  // Cursor pages keep memory flat however many people match.
  async *readPeople(
    query: CampaignAudiencePersonQuery,
  ): AsyncGenerator<CampaignAudiencePersonPage> {
    const maxPageCount = Math.ceil(
      CAMPAIGN_AUDIENCE_LIMITS.crmMaxPeople /
        CAMPAIGN_AUDIENCE_LIMITS.personPageSize,
    );
    let after: string | undefined;
    let totalCount = 0;

    for (let pageIndex = 0; pageIndex < maxPageCount; pageIndex++) {
      const { results } = await withWorkspaceAuthContext(
        query.queryRunnerContext.authContext,
        () =>
          this.commonFindManyQueryRunnerService.execute(
            {
              filter: query.filter,
              selectedFields: {
                ...(pageIndex === 0 && { totalCount: true }),
                edges: {
                  node: {
                    id: true,
                    emails: { primaryEmail: true },
                    name: { firstName: true, lastName: true },
                  },
                },
              },
              first: CAMPAIGN_AUDIENCE_LIMITS.personPageSize,
              after,
            },
            query.queryRunnerContext,
          ),
      );

      const { records, pageInfo } = results;

      if (pageIndex === 0) {
        totalCount = Number(results.totalCount ?? records.length);

        if (totalCount > CAMPAIGN_AUDIENCE_LIMITS.crmMaxPeople) {
          throw new CampaignAudienceSyncException(
            'tooManyPeople',
            String(totalCount),
          );
        }
      }

      yield { members: records.map(mapPersonToAudienceMember), totalCount };

      if (!pageInfo.hasNextPage) {
        return;
      }

      if (!isDefined(pageInfo.endCursor) || pageInfo.endCursor === after) {
        throw new CampaignAudienceSyncException(
          'unexpected',
          'People pagination did not advance',
        );
      }

      after = pageInfo.endCursor;
    }

    throw new CampaignAudienceSyncException('tooManyPeople');
  }
}
