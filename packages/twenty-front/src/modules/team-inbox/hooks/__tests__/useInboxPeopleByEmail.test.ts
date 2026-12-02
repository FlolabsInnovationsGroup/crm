import { renderHook } from '@testing-library/react';
import { FieldMetadataType } from 'twenty-shared/types';

import { useInboxPeopleByEmail } from '@/team-inbox/hooks/useInboxPeopleByEmail';

jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: jest.fn(),
}));
jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: jest.fn(),
}));

const TIME_ZONE_FIELD = {
  name: 'timeZone',
  type: FieldMetadataType.TEXT,
  isActive: true,
  options: null,
};

const PERSON_RECORD = {
  __typename: 'Person',
  id: 'person-id',
  name: { firstName: 'Ada', lastName: 'Lovelace' },
  emails: { primaryEmail: 'Ada@gmail.com' },
  timeZone: 'UTC+02:00',
};

const renderWithPersonFields = (fields: (typeof TIME_ZONE_FIELD)[]) => {
  const { useObjectMetadataItem } = jest.requireMock(
    '@/object-metadata/hooks/useObjectMetadataItem',
  );
  const { useFindManyRecords } = jest.requireMock(
    '@/object-record/hooks/useFindManyRecords',
  );

  useObjectMetadataItem.mockReturnValue({ objectMetadataItem: { fields } });
  useFindManyRecords.mockReturnValue({ records: [PERSON_RECORD] });

  const { result } = renderHook(() => useInboxPeopleByEmail(['ada@gmail.com']));

  return {
    person: result.current.get('ada@gmail.com'),
    recordGqlFields: useFindManyRecords.mock.calls[0][0].recordGqlFields,
  };
};

describe('useInboxPeopleByEmail', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('reads the time zone when the field exists', () => {
    const { person, recordGqlFields } = renderWithPersonFields([
      TIME_ZONE_FIELD,
    ]);

    expect(recordGqlFields).toHaveProperty('timeZone', true);
    expect(person?.timeZone).toBe('UTC+02:00');
  });

  it('does not query the time zone when the field does not exist', () => {
    const { person, recordGqlFields } = renderWithPersonFields([]);

    expect(recordGqlFields).not.toHaveProperty('timeZone');
    expect(person?.timeZone).toBe('');
  });
});
