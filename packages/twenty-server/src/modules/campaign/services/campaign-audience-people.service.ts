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
import { type CommonFindManyOutput } from 'src/engine/api/common/types/common-find-many-output.type';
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
};

export type CampaignAudiencePeopleReader = {
  totalCount: number;
  hasMorePages: boolean;
  firstPageValidCount: number;
  pages: AsyncIterable<CampaignAudiencePersonPage>;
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

  // Reads the first page now, so a missing permission or a view over the
  // limit fails the request; the rest is read later, page by page.
  async openPeople(
    query: CampaignAudiencePersonQuery,
  ): Promise<CampaignAudiencePeopleReader> {
    const firstPage = await this.readPage(query, undefined);
    const totalCount = Number(firstPage.totalCount ?? firstPage.records.length);

    if (totalCount > CAMPAIGN_AUDIENCE_LIMITS.crmMaxPeople) {
      throw new CampaignAudienceSyncException(
        'tooManyPeople',
        String(totalCount),
      );
    }

    return {
      totalCount,
      hasMorePages: firstPage.pageInfo.hasNextPage,
      firstPageValidCount: firstPage.records
        .map(mapPersonToAudienceMember)
        .filter(isDefined).length,
      pages: this.readPages(query, firstPage),
    };
  }

  // Cursor pages keep memory flat however many people match.
  private async *readPages(
    query: CampaignAudiencePersonQuery,
    firstPage: CommonFindManyOutput,
  ): AsyncGenerator<CampaignAudiencePersonPage> {
    const maxPageCount = Math.ceil(
      CAMPAIGN_AUDIENCE_LIMITS.crmMaxPeople /
        CAMPAIGN_AUDIENCE_LIMITS.personPageSize,
    );
    let page = firstPage;
    let after: string | undefined;

    for (let pageIndex = 1; ; pageIndex++) {
      yield { members: page.records.map(mapPersonToAudienceMember) };

      const { hasNextPage, endCursor } = page.pageInfo;

      if (!hasNextPage) {
        return;
      }

      if (!isDefined(endCursor) || endCursor === after) {
        throw new CampaignAudienceSyncException(
          'unexpected',
          'People pagination did not advance',
        );
      }

      if (pageIndex >= maxPageCount) {
        throw new CampaignAudienceSyncException('tooManyPeople');
      }

      after = endCursor;
      page = await this.readPage(query, after);
    }
  }

  private async readPage(
    query: CampaignAudiencePersonQuery,
    after: string | undefined,
  ): Promise<CommonFindManyOutput> {
    const { results } = await withWorkspaceAuthContext(
      query.queryRunnerContext.authContext,
      () =>
        this.commonFindManyQueryRunnerService.execute(
          {
            filter: query.filter,
            selectedFields: {
              ...(!isDefined(after) && { totalCount: true }),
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

    return results;
  }
}
