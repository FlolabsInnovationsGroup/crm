import Papa from 'papaparse';
import { emailSchema } from 'twenty-shared/utils';

import { CAMPAIGN_AUDIENCE_CSV_HEADERS } from '@/campaigns/constants/CampaignAudienceCsvHeaders';
import { CAMPAIGN_AUDIENCE_CSV_LIMITS } from '@/campaigns/constants/CampaignAudienceCsvLimits';

export type CampaignAudienceCsvPreviewError =
  | 'empty'
  | 'tooLarge'
  | 'tooManyRows'
  | 'missingEmailColumn';

export type CampaignAudienceCsvInvalidRow = {
  // 1-based, the header being row 1.
  rowNumber: number;
  value: string;
};

export type CampaignAudienceCsvPreview =
  | { isValid: false; error: CampaignAudienceCsvPreviewError }
  | {
      isValid: true;
      rowCount: number;
      validCount: number;
      duplicateCount: number;
      invalidRowCount: number;
      invalidRows: CampaignAudienceCsvInvalidRow[];
    };

const normalizeHeader = (header: string) =>
  header.toLowerCase().replace(/[^a-z0-9]/g, '');

// Same rule as the server: whichever of comma or semicolon the header row uses more.
const detectDelimiter = (content: string): ',' | ';' => {
  let commaCount = 0;
  let semicolonCount = 0;
  let isQuoted = false;

  for (const character of content) {
    if (character === '"') {
      isQuoted = !isQuoted;
    } else if (!isQuoted && (character === '\n' || character === '\r')) {
      break;
    } else if (!isQuoted && character === ',') {
      commaCount++;
    } else if (!isQuoted && character === ';') {
      semicolonCount++;
    }
  }

  return semicolonCount > commaCount ? ';' : ',';
};

// Advisory only: the server parses the file again and decides what is imported.
export const buildCampaignAudienceCsvPreview = (
  content: string,
  fileSizeInBytes: number,
): CampaignAudienceCsvPreview => {
  if (fileSizeInBytes > CAMPAIGN_AUDIENCE_CSV_LIMITS.maxBytes) {
    return { isValid: false, error: 'tooLarge' };
  }

  const text = content.replace(/^\uFEFF/, '');
  const { data } = Papa.parse<string[]>(text, {
    delimiter: detectDelimiter(text),
    skipEmptyLines: false,
  });
  const [headerRecord, ...dataRecords] = data;

  if (headerRecord === undefined || text.trim() === '') {
    return { isValid: false, error: 'empty' };
  }

  const headers = headerRecord.map(normalizeHeader);
  const findColumn = (candidates: readonly string[]) =>
    headers.findIndex((header) => candidates.includes(header));
  const emailIndex = findColumn(CAMPAIGN_AUDIENCE_CSV_HEADERS.email);

  if (emailIndex < 0) {
    return { isValid: false, error: 'missingEmailColumn' };
  }

  const rows = dataRecords
    .map((values, index) => ({ values, rowNumber: index + 2 }))
    .filter(({ values }) => values.some((value) => value.trim() !== ''));

  if (rows.length === 0) {
    return { isValid: false, error: 'empty' };
  }

  if (rows.length > CAMPAIGN_AUDIENCE_CSV_LIMITS.maxRows) {
    return { isValid: false, error: 'tooManyRows' };
  }

  const seenEmails = new Set<string>();
  const invalidRows: CampaignAudienceCsvInvalidRow[] = [];
  let invalidRowCount = 0;
  let duplicateCount = 0;

  for (const { values, rowNumber } of rows) {
    const email = (values[emailIndex] ?? '').trim().toLowerCase();

    if (!emailSchema.safeParse(email).success) {
      invalidRowCount++;

      if (
        invalidRows.length < CAMPAIGN_AUDIENCE_CSV_LIMITS.invalidRowSampleSize
      ) {
        invalidRows.push({
          rowNumber,
          value: (values[emailIndex] ?? '').trim(),
        });
      }
      continue;
    }

    if (seenEmails.has(email)) {
      duplicateCount++;
      continue;
    }

    seenEmails.add(email);
  }

  return {
    isValid: true,
    rowCount: rows.length,
    validCount: seenEmails.size,
    duplicateCount,
    invalidRowCount,
    invalidRows,
  };
};
