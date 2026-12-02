import { FieldMetadataType } from 'twenty-shared/types';

import { buildAudiencePersonFilter } from 'src/modules/campaign/utils/build-audience-person-filter.util';
import { mapPersonToAudienceMember } from 'src/modules/campaign/utils/map-person-to-audience-member.util';

const CITY_FIELD = {
  id: '20202020-0000-4000-8000-000000000001',
  name: 'city',
  type: FieldMetadataType.TEXT,
  label: 'City',
};

const STAGE_FILTER = { stage: { in: ['APPLIED', 'INTERVIEW'] } };

describe('buildAudiencePersonFilter', () => {
  it('keeps the view filter as it is when there is no search', () => {
    expect(
      buildAudiencePersonFilter({
        viewFilter: STAGE_FILTER,
        anyFieldFilterValue: '  ',
        fields: [CITY_FIELD],
      }),
    ).toEqual(STAGE_FILTER);
  });

  it('combines the view filter with its saved search', () => {
    expect(
      buildAudiencePersonFilter({
        viewFilter: STAGE_FILTER,
        anyFieldFilterValue: 'Tunis',
        fields: [CITY_FIELD],
      }),
    ).toEqual({
      and: [STAGE_FILTER, { or: [{ city: { ilike: '%Tunis%' } }] }],
    });
  });

  it('matches everyone for a view without filters', () => {
    expect(
      buildAudiencePersonFilter({
        viewFilter: {},
        anyFieldFilterValue: null,
        fields: [CITY_FIELD],
      }),
    ).toEqual({});
  });
});

describe('mapPersonToAudienceMember', () => {
  it('uses the primary email and the full name', () => {
    expect(
      mapPersonToAudienceMember({
        id: '1',
        emails: { primaryEmail: ' Ada@Example.com ', additionalEmails: [] },
        name: { firstName: 'Ada', lastName: 'Lovelace' },
      }),
    ).toEqual({ email: 'ada@example.com', name: 'Ada Lovelace' });
  });

  it.each([
    [{ id: '1', emails: { primaryEmail: '' }, name: null }],
    [{ id: '2', emails: null, name: { firstName: 'Ada' } }],
    [{ id: '3', emails: { primaryEmail: 'not-an-email' }, name: null }],
  ])('skips a person without a valid primary email', (person) => {
    expect(mapPersonToAudienceMember(person)).toBeNull();
  });
});
