import { isNonEmptyString } from '@sniptt/guards';
import {
  type PartialFieldMetadataItem,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import {
  isEmptyObject,
  turnAnyFieldFilterIntoRecordGqlFilter,
} from 'twenty-shared/utils';

// The view's own filters plus its saved search box, as the People page applies them.
export const buildAudiencePersonFilter = ({
  viewFilter,
  anyFieldFilterValue,
  fields,
}: {
  viewFilter: RecordGqlOperationFilter;
  anyFieldFilterValue: string | null | undefined;
  fields: PartialFieldMetadataItem[];
}): RecordGqlOperationFilter => {
  const filters = [viewFilter];

  if (isNonEmptyString(anyFieldFilterValue?.trim())) {
    filters.push(
      turnAnyFieldFilterIntoRecordGqlFilter({
        filterValue: anyFieldFilterValue.trim(),
        fields,
      }).recordGqlOperationFilter,
    );
  }

  const nonEmptyFilters = filters.filter((filter) => !isEmptyObject(filter));

  if (nonEmptyFilters.length <= 1) {
    return nonEmptyFilters[0] ?? {};
  }

  return { and: nonEmptyFilters };
};
