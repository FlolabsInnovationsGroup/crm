import { isDefined } from 'twenty-shared/utils';

import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { type CampaignAudienceMember } from 'src/modules/campaign/types/campaign-audience-sync.type';
import { normalizeCampaignAudienceMember } from 'src/modules/campaign/utils/normalize-campaign-audience-member.util';

// Compared after lowercasing and dropping everything but letters and digits.
const EMAIL_HEADERS = [
  'email',
  'emailaddress',
  'mail',
  'emails',
  'primaryemail',
  'emailsprimaryemail',
];
const NAME_HEADERS = ['name', 'fullname', 'contactname', 'displayname'];
const FIRST_NAME_HEADERS = ['firstname', 'givenname', 'namefirstname'];
const LAST_NAME_HEADERS = ['lastname', 'surname', 'familyname', 'namelastname'];

const INVALID_ROW_SAMPLE_SIZE = 20;

export type CampaignAudienceCsvError =
  | 'empty'
  | 'tooLarge'
  | 'tooManyRows'
  | 'missingEmailColumn';

export type CampaignAudienceCsvInvalidRow = {
  // 1-based, the header being row 1.
  rowNumber: number;
  value: string;
};

export type CampaignAudienceCsvResult =
  | { isValid: false; error: CampaignAudienceCsvError }
  | {
      isValid: true;
      members: CampaignAudienceMember[];
      rowCount: number;
      duplicateCount: number;
      invalidRowCount: number;
      invalidRows: CampaignAudienceCsvInvalidRow[];
    };

const normalizeHeader = (header: string): string =>
  header.toLowerCase().replace(/[^a-z0-9]/g, '');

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

// RFC 4180: quoted fields may hold the delimiter, line breaks and "" for a quote.
const parseCsvRecords = (content: string, delimiter: string): string[][] => {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let isQuoted = false;
  let isFieldStart = true;

  for (let index = 0; index < content.length; index++) {
    const character = content[index];

    if (isQuoted) {
      if (character !== '"') {
        field += character;
      } else if (content[index + 1] === '"') {
        field += '"';
        index++;
      } else {
        isQuoted = false;
      }
      continue;
    }

    if (character === '"' && isFieldStart) {
      isQuoted = true;
      isFieldStart = false;
    } else if (character === delimiter) {
      record.push(field);
      field = '';
      isFieldStart = true;
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && content[index + 1] === '\n') {
        index++;
      }
      record.push(field);
      records.push(record);
      record = [];
      field = '';
      isFieldStart = true;
    } else {
      field += character;
      isFieldStart = false;
    }
  }

  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  return records;
};

const findColumnIndex = (headers: string[], candidates: string[]): number =>
  headers.findIndex((header) => candidates.includes(header));

const readColumn = (values: string[], index: number): string =>
  index >= 0 ? (values[index] ?? '').trim() : '';

export const parseCampaignAudienceCsv = (
  content: string,
): CampaignAudienceCsvResult => {
  if (
    Buffer.byteLength(content, 'utf8') > CAMPAIGN_AUDIENCE_LIMITS.csvMaxBytes
  ) {
    return { isValid: false, error: 'tooLarge' };
  }

  const text = content.replace(/^\uFEFF/, '');
  const [headerRecord, ...dataRecords] = parseCsvRecords(
    text,
    detectDelimiter(text),
  );

  if (!isDefined(headerRecord)) {
    return { isValid: false, error: 'empty' };
  }

  const headers = headerRecord.map(normalizeHeader);
  const emailIndex = findColumnIndex(headers, EMAIL_HEADERS);
  const nameIndex = findColumnIndex(headers, NAME_HEADERS);
  const firstNameIndex = findColumnIndex(headers, FIRST_NAME_HEADERS);
  const lastNameIndex = findColumnIndex(headers, LAST_NAME_HEADERS);

  if (emailIndex < 0) {
    return { isValid: false, error: 'missingEmailColumn' };
  }

  const rows = dataRecords
    .map((values, index) => ({ values, rowNumber: index + 2 }))
    .filter(({ values }) => values.some((value) => value.trim() !== ''));

  if (rows.length === 0) {
    return { isValid: false, error: 'empty' };
  }

  if (rows.length > CAMPAIGN_AUDIENCE_LIMITS.csvMaxRows) {
    return { isValid: false, error: 'tooManyRows' };
  }

  const members: CampaignAudienceMember[] = [];
  const seenEmails = new Set<string>();
  const invalidRows: CampaignAudienceCsvInvalidRow[] = [];
  let invalidRowCount = 0;
  let duplicateCount = 0;

  for (const { values, rowNumber } of rows) {
    const name =
      nameIndex >= 0
        ? readColumn(values, nameIndex)
        : `${readColumn(values, firstNameIndex)} ${readColumn(values, lastNameIndex)}`;
    const member = normalizeCampaignAudienceMember({
      email: readColumn(values, emailIndex),
      name,
    });

    if (!isDefined(member)) {
      invalidRowCount++;

      if (invalidRows.length < INVALID_ROW_SAMPLE_SIZE) {
        invalidRows.push({ rowNumber, value: readColumn(values, emailIndex) });
      }
      continue;
    }

    if (seenEmails.has(member.email)) {
      duplicateCount++;
      continue;
    }

    seenEmails.add(member.email);
    members.push(member);
  }

  return {
    isValid: true,
    members,
    rowCount: rows.length,
    duplicateCount,
    invalidRowCount,
    invalidRows,
  };
};
