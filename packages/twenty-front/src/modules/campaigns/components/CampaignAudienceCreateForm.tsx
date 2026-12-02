import { useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ChangeEvent, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconUpload } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { CAMPAIGN_AUDIENCE_CSV_LIMITS } from '@/campaigns/constants/CampaignAudienceCsvLimits';
import {
  CREATE_CAMPAIGN_AUDIENCE_FROM_CSV,
  CREATE_CAMPAIGN_AUDIENCE_FROM_VIEW,
} from '@/campaigns/graphql/mutations/campaignAudienceMutations';
import { GET_CAMPAIGN_AUDIENCE_VIEWS } from '@/campaigns/graphql/queries/getCampaignAudiences';
import { useCampaignMutation } from '@/campaigns/hooks/useCampaignMutation';
import { type CampaignAudienceView } from '@/campaigns/types/CampaignAudienceDetails';
import {
  buildCampaignAudienceCsvPreview,
  type CampaignAudienceCsvPreview,
  type CampaignAudienceCsvPreviewError,
} from '@/campaigns/utils/buildCampaignAudienceCsvPreview';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';

const StyledForm = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledRow = styled.div`
  align-items: flex-end;
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: 1fr 1fr;
`;

const StyledFileRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledHiddenInput = styled.input`
  display: none;
`;

const StyledHint = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const StyledPreview = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledError = styled.span`
  color: ${themeCssVariables.font.color.danger};
`;

const StyledButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: flex-end;
`;

type CampaignAudienceCreateMode = 'crmView' | 'csv';

type SelectedCsvFile = {
  name: string;
  content: string;
  preview: CampaignAudienceCsvPreview;
};

type CampaignAudienceCreateFormProps = {
  onCreated: () => void;
  onCancel: () => void;
};

export const CampaignAudienceCreateForm = ({
  onCreated,
  onCancel,
}: CampaignAudienceCreateFormProps) => {
  const { t } = useLingui();
  const apolloCoreClient = useApolloCoreClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createFromView = useCampaignMutation(
    CREATE_CAMPAIGN_AUDIENCE_FROM_VIEW,
  );
  const createFromCsv = useCampaignMutation(CREATE_CAMPAIGN_AUDIENCE_FROM_CSV);
  const { data: viewsData } = useQuery<{
    getCampaignAudienceViews: CampaignAudienceView[];
  }>(GET_CAMPAIGN_AUDIENCE_VIEWS, {
    client: apolloCoreClient,
    fetchPolicy: 'cache-and-network',
  });

  const [mode, setMode] = useState<CampaignAudienceCreateMode>('crmView');
  const [name, setName] = useState('');
  const [viewId, setViewId] = useState('');
  const [csvFile, setCsvFile] = useState<SelectedCsvFile | null>(null);

  const csvErrorMessages: Record<CampaignAudienceCsvPreviewError, string> = {
    empty: t`The file has no rows.`,
    tooLarge: t`The file is larger than 10 MB.`,
    tooManyRows: t`The file has more than 50,000 rows.`,
    missingEmailColumn: t`The first row needs an "email" column. A "name" column is optional.`,
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    event.target.value = '';

    if (!isDefined(file)) {
      return;
    }

    const content =
      file.size > CAMPAIGN_AUDIENCE_CSV_LIMITS.maxBytes
        ? ''
        : await file.text();

    setCsvFile({
      name: file.name,
      content,
      preview: buildCampaignAudienceCsvPreview(content, file.size),
    });
  };

  const trimmedName = name.trim();
  const isCsvReady =
    csvFile?.preview.isValid === true && csvFile.preview.validCount > 0;
  const isComplete =
    isNonEmptyString(trimmedName) &&
    (mode === 'crmView' ? isNonEmptyString(viewId) : isCsvReady);
  const isLoading = createFromView.loading || createFromCsv.loading;
  const successMessage = t`Audience created. People are added in the background; the list below shows the progress. It can be picked for a campaign once it has finished.`;

  const handleCreate = async () => {
    if (!isComplete) {
      return;
    }

    const isCreated =
      mode === 'crmView'
        ? await createFromView.run(
            { input: { name: trimmedName, viewId } },
            successMessage,
          )
        : await createFromCsv.run(
            { input: { name: trimmedName, csv: csvFile?.content ?? '' } },
            successMessage,
          );

    if (isCreated) {
      onCreated();
    }
  };

  const renderCsvPreview = (preview: CampaignAudienceCsvPreview) => {
    if (!preview.isValid) {
      return <StyledError>{csvErrorMessages[preview.error]}</StyledError>;
    }

    const { rowCount, validCount, duplicateCount, invalidRowCount } = preview;

    return (
      <StyledPreview>
        <span>{t`${rowCount} rows: ${validCount} addresses to add, ${duplicateCount} duplicates, ${invalidRowCount} invalid.`}</span>
        {preview.invalidRows.map(({ rowNumber, value }) => (
          <StyledError key={rowNumber}>
            {isNonEmptyString(value)
              ? t`Row ${rowNumber}: "${value}" is not a valid email`
              : t`Row ${rowNumber}: no email`}
          </StyledError>
        ))}
        {invalidRowCount > preview.invalidRows.length && (
          <StyledHint>{t`Only the first invalid rows are listed.`}</StyledHint>
        )}
        {validCount === 0 && (
          <StyledError>{t`The file has no valid email address.`}</StyledError>
        )}
      </StyledPreview>
    );
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`New audience`}
        description={t`Creates a list on the campaign server. Anyone who unsubscribed from any campaign list, or is blocked, is left out.`}
      />
      <StyledForm>
        <StyledRow>
          <SettingsTextInput
            instanceId="campaign-audience-name"
            label={t`Audience name`}
            value={name}
            onChange={setName}
            fullWidth
          />
          <Select
            dropdownId="campaign-audience-mode"
            label={t`People from`}
            fullWidth
            value={mode}
            onChange={setMode}
            options={[
              { value: 'crmView', label: t`A saved People view` },
              { value: 'csv', label: t`A CSV file` },
            ]}
          />
        </StyledRow>
        {mode === 'crmView' ? (
          <>
            <Select
              dropdownId="campaign-audience-view"
              label={t`People view`}
              fullWidth
              withSearchInput
              value={viewId}
              onChange={setViewId}
              emptyOption={{ value: '', label: t`Pick a view` }}
              options={(viewsData?.getCampaignAudienceViews ?? []).map(
                (view) => ({ value: view.id, label: view.name }),
              )}
            />
            <StyledHint>{t`Everyone the view shows now who has a valid primary email, except people who unsubscribed from any campaign list or are blocked. Refresh adds people who match later and never removes anyone.`}</StyledHint>
          </>
        ) : (
          <>
            <StyledFileRow>
              <Button
                variant="outline"
                startIcon={<IconUpload />}
                onClick={() => fileInputRef.current?.click()}
              >{t`Choose CSV file`}</Button>
              <StyledHint>
                {csvFile?.name ??
                  t`An "email" column and an optional "name" column, comma or semicolon separated. Up to 50,000 rows and 10 MB.`}
              </StyledHint>
              <StyledHiddenInput
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
              />
            </StyledFileRow>
            {isDefined(csvFile) && renderCsvPreview(csvFile.preview)}
          </>
        )}
        <StyledButtons>
          <Button variant="ghost" onClick={onCancel}>{t`Cancel`}</Button>
          <Button
            variant="solid"
            color="accent"
            onClick={handleCreate}
            loading={isLoading}
            disabled={!isComplete || isLoading}
          >{t`Create audience`}</Button>
        </StyledButtons>
      </StyledForm>
    </Section.Root>
  );
};
