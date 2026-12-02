import {
  FieldMetadataType,
  ViewFilterOperand,
  ViewVisibility,
} from 'twenty-shared/types';

import { type CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { type WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { ViewQueryParamsService } from 'src/engine/metadata-modules/view/services/view-query-params.service';
import { type ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import {
  CampaignAudiencePeopleService,
  type CampaignAudiencePersonQuery,
} from 'src/modules/campaign/services/campaign-audience-people.service';

jest.mock('src/engine/metadata-modules/view/services/view.service', () => ({
  ViewService: class {},
}));
jest.mock(
  'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service',
  () => ({ WorkspaceManyOrAllFlatEntityMapsCacheService: class {} }),
);
jest.mock('src/engine/twenty-orm/workspace-orm.manager', () => ({
  WorkspaceOrmManager: class {},
}));
jest.mock(
  'src/engine/api/common/common-query-runners/common-find-many-query-runner.service',
  () => ({ CommonFindManyQueryRunnerService: class {} }),
);
jest.mock(
  'src/engine/core-modules/record-crud/services/common-api-context-builder.service',
  () => ({ CommonApiContextBuilderService: class {} }),
);

const STAGE_FIELD = {
  id: 'stage-field-id',
  universalIdentifier: 'stage-field',
  name: 'stage',
  label: 'Stage',
  type: FieldMetadataType.MULTI_SELECT,
  isActive: true,
  options: [
    { id: 'applied', label: 'Applied', value: 'APPLIED', position: 0 },
    { id: 'hired', label: 'Hired', value: 'HIRED', position: 1 },
  ],
};
const COUNTRY_FIELD = {
  id: 'country-field-id',
  universalIdentifier: 'country-field',
  name: 'country',
  label: 'Country',
  type: FieldMetadataType.TEXT,
  isActive: true,
  options: null,
};
const SALARY_FIELD = {
  ...COUNTRY_FIELD,
  id: 'salary-field-id',
  universalIdentifier: 'salary-field',
  name: 'salary',
};

const PERSON_OBJECT = {
  id: 'person-object-id',
  universalIdentifier: 'person-object',
  nameSingular: 'person',
  labelSingular: 'person',
  labelPlural: 'people',
  fieldIds: [STAGE_FIELD.id, COUNTRY_FIELD.id, SALARY_FIELD.id],
};

const COMPANY_OBJECT = {
  id: 'company-object-id',
  universalIdentifier: 'company-object',
  nameSingular: 'company',
};

const toFlatMaps = (
  entities: { id: string; universalIdentifier: string }[],
) => ({
  universalIdentifierById: Object.fromEntries(
    entities.map((entity) => [entity.id, entity.universalIdentifier]),
  ),
  byUniversalIdentifier: Object.fromEntries(
    entities.map((entity) => [entity.universalIdentifier, entity]),
  ),
});

const FLAT_FIELD_MAPS = toFlatMaps([STAGE_FIELD, COUNTRY_FIELD, SALARY_FIELD]);

const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
} as unknown as UserWorkspaceAuthContext;

const APPLIED_IN_TUNISIA_VIEW = {
  id: 'view-id',
  name: 'Applied in Tunisia',
  objectMetadataId: PERSON_OBJECT.id,
  visibility: ViewVisibility.WORKSPACE,
  anyFieldFilterValue: null,
  viewFilters: [
    {
      id: 'stage-filter',
      fieldMetadataId: STAGE_FIELD.id,
      operand: ViewFilterOperand.CONTAINS,
      value: ['APPLIED'],
    },
    {
      id: 'country-filter',
      fieldMetadataId: COUNTRY_FIELD.id,
      operand: ViewFilterOperand.CONTAINS,
      value: 'Tunisia',
    },
  ],
};

describe('CampaignAudiencePeopleService', () => {
  let findByIdWithRelations: jest.Mock;
  let findByObjectMetadataId: jest.Mock;
  let execute: jest.Mock;
  let service: CampaignAudiencePeopleService;

  beforeEach(() => {
    findByIdWithRelations = jest
      .fn()
      .mockResolvedValue(APPLIED_IN_TUNISIA_VIEW);
    findByObjectMetadataId = jest.fn();
    execute = jest.fn();

    const viewService = {
      findByIdWithRelations,
      findByObjectMetadataId,
    } as unknown as ViewService;

    service = new CampaignAudiencePeopleService(
      new ViewQueryParamsService(
        viewService,
        {
          getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
            flatObjectMetadataMaps: toFlatMaps([PERSON_OBJECT, COMPANY_OBJECT]),
            flatFieldMetadataMaps: FLAT_FIELD_MAPS,
          }),
        } as unknown as WorkspaceManyOrAllFlatEntityMapsCacheService,
        {
          getRepository: () => ({ findOne: async () => null }),
        } as unknown as WorkspaceOrmManager,
      ),
      viewService,
      {
        build: jest.fn().mockResolvedValue({
          queryRunnerContext: {
            authContext: AUTH_CONTEXT,
            flatFieldMetadataMaps: FLAT_FIELD_MAPS,
          },
          flatObjectMetadata: PERSON_OBJECT,
          objectsPermissions: {
            [PERSON_OBJECT.id]: {
              restrictedFields: { [SALARY_FIELD.id]: { canRead: false } },
            },
          },
        }),
      } as unknown as CommonApiContextBuilderService,
      { execute } as unknown as CommonFindManyQueryRunnerService,
    );
  });

  it('turns the view filters into the same record filter the People page uses', async () => {
    const query = await service.resolveView({
      authContext: AUTH_CONTEXT,
      viewId: 'view-id',
    });

    expect(query.viewName).toBe('Applied in Tunisia');
    expect(query.filter).toEqual({
      and: [
        { stage: { containsAny: ['APPLIED'] } },
        { country: { ilike: '%Tunisia%' } },
      ],
    });
  });

  it('adds the saved search over readable fields only', async () => {
    findByIdWithRelations.mockResolvedValue({
      ...APPLIED_IN_TUNISIA_VIEW,
      viewFilters: [],
      anyFieldFilterValue: 'Sfax',
    });

    const query = await service.resolveView({
      authContext: AUTH_CONTEXT,
      viewId: 'view-id',
    });

    expect(JSON.stringify(query.filter)).toContain(
      '"country":{"ilike":"%Sfax%"}',
    );
    expect(JSON.stringify(query.filter)).not.toContain('salary');
  });

  it.each([
    [
      'a view of another object',
      { ...APPLIED_IN_TUNISIA_VIEW, objectMetadataId: COMPANY_OBJECT.id },
    ],
    ['a missing view', null],
    [
      "someone else's unlisted view",
      {
        ...APPLIED_IN_TUNISIA_VIEW,
        visibility: ViewVisibility.UNLISTED,
        createdByUserWorkspaceId: 'someone-else',
      },
    ],
  ])('refuses %s', async (_description, view) => {
    findByIdWithRelations.mockResolvedValue(view);

    await expect(
      service.resolveView({ authContext: AUTH_CONTEXT, viewId: 'view-id' }),
    ).rejects.toMatchObject({ code: 'viewUnavailable' });
  });

  it('lists People views with their placeholder names filled in', async () => {
    findByObjectMetadataId.mockResolvedValue([
      { id: 'all', name: 'All {objectLabelPlural}' },
      { id: 'applied', name: 'Applied' },
    ]);

    await expect(service.listPeopleViews(AUTH_CONTEXT)).resolves.toEqual([
      { id: 'all', name: 'All People' },
      { id: 'applied', name: 'Applied' },
    ]);
    expect(findByObjectMetadataId).toHaveBeenCalledWith(
      'workspace-id',
      PERSON_OBJECT.id,
      'user-workspace-id',
      expect.any(Array),
    );
  });

  describe('openPeople', () => {
    const QUERY = {
      viewName: 'Applied',
      filter: { stage: { containsAny: ['APPLIED'] } },
      queryRunnerContext: { authContext: AUTH_CONTEXT },
    } as unknown as CampaignAudiencePersonQuery;

    const person = (id: string, primaryEmail: string) => ({
      id,
      emails: { primaryEmail },
      name: { firstName: 'Person', lastName: id },
    });

    it('reads the first page at once and the rest with a cursor, counting once', async () => {
      execute
        .mockResolvedValueOnce({
          results: {
            records: [person('1', 'one@example.com'), person('2', '')],
            totalCount: 3,
            pageInfo: { hasNextPage: true, endCursor: 'cursor-1' },
          },
        })
        .mockResolvedValueOnce({
          results: {
            records: [person('3', 'three@example.com')],
            pageInfo: { hasNextPage: false, endCursor: 'cursor-2' },
          },
        });

      const reader = await service.openPeople(QUERY);

      expect(reader).toMatchObject({
        totalCount: 3,
        hasMorePages: true,
        firstPageValidCount: 1,
      });
      expect(execute).toHaveBeenCalledTimes(1);

      const pages = [];

      for await (const page of reader.pages) {
        pages.push(page);
      }

      expect(pages).toEqual([
        { members: [{ email: 'one@example.com', name: 'Person 1' }, null] },
        { members: [{ email: 'three@example.com', name: 'Person 3' }] },
      ]);
      expect(execute.mock.calls[0][0]).toMatchObject({
        filter: QUERY.filter,
        first: 500,
        after: undefined,
        selectedFields: { totalCount: true },
      });
      expect(execute.mock.calls[1][0].after).toBe('cursor-1');
      expect(
        execute.mock.calls[1][0].selectedFields.totalCount,
      ).toBeUndefined();
    });

    it('refuses a view larger than the limit before reading on', async () => {
      execute.mockResolvedValueOnce({
        results: {
          records: [],
          totalCount: 100_001,
          pageInfo: { hasNextPage: true, endCursor: 'cursor-1' },
        },
      });

      await expect(service.openPeople(QUERY)).rejects.toMatchObject({
        code: 'tooManyPeople',
        detail: '100001',
      });
      expect(execute).toHaveBeenCalledTimes(1);
    });
  });
});
