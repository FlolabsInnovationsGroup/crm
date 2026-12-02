import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { parseCampaignAudienceCsv } from 'src/modules/campaign/utils/parse-campaign-audience-csv.util';

describe('parseCampaignAudienceCsv', () => {
  it('reads email and name columns, trimming and lowercasing addresses', () => {
    const result = parseCampaignAudienceCsv(
      'Email,Name\n  Ada@Example.com , Ada  Lovelace \nbob@example.com,\n',
    );

    expect(result).toEqual({
      isValid: true,
      members: [
        { email: 'ada@example.com', name: 'Ada Lovelace' },
        { email: 'bob@example.com', name: '' },
      ],
      rowCount: 2,
      duplicateCount: 0,
      invalidRowCount: 0,
      invalidRows: [],
    });
  });

  it('detects semicolons and accepts header variants', () => {
    const result = parseCampaignAudienceCsv(
      '\uFEFFE-mail Address;First name;Last name\r\nada@example.com;Ada;Lovelace\r\n',
    );

    expect(result).toMatchObject({
      isValid: true,
      members: [{ email: 'ada@example.com', name: 'Ada Lovelace' }],
    });
  });

  it('accepts the headers of a Twenty people export', () => {
    const result = parseCampaignAudienceCsv(
      'Name / First Name,Name / Last Name,Emails / Primary Email\nAda,Lovelace,ada@example.com\n',
    );

    expect(result).toMatchObject({
      members: [{ email: 'ada@example.com', name: 'Ada Lovelace' }],
    });
  });

  it('handles quoted fields with delimiters, quotes and line breaks', () => {
    const result = parseCampaignAudienceCsv(
      'name,email\n"Lovelace, Ada ""Countess""",ada@example.com\n"Multi\nline",bob@example.com\n',
    );

    expect(result).toMatchObject({
      isValid: true,
      members: [
        { email: 'ada@example.com', name: 'Lovelace, Ada "Countess"' },
        { email: 'bob@example.com', name: 'Multi line' },
      ],
    });
  });

  it('dedupes case-insensitively and reports invalid rows with their row number', () => {
    const result = parseCampaignAudienceCsv(
      'email\nada@example.com\nADA@example.com\nnot-an-email\n\n,\nbob@example.com\n',
    );

    expect(result).toEqual({
      isValid: true,
      members: [
        { email: 'ada@example.com', name: '' },
        { email: 'bob@example.com', name: '' },
      ],
      rowCount: 4,
      duplicateCount: 1,
      invalidRowCount: 1,
      invalidRows: [{ rowNumber: 4, value: 'not-an-email' }],
    });
  });

  it.each([
    ['', 'empty'],
    ['email\n\n', 'empty'],
    ['contact,phone\nada@example.com,1\n', 'missingEmailColumn'],
    ['name\nAda\n', 'missingEmailColumn'],
  ])('refuses %p with %s', (content, error) => {
    expect(parseCampaignAudienceCsv(content)).toEqual({
      isValid: false,
      error,
    });
  });

  it('refuses more rows than the limit', () => {
    const rows = Array.from(
      { length: CAMPAIGN_AUDIENCE_LIMITS.csvMaxRows + 1 },
      (_, index) => `person${index}@example.com`,
    );

    expect(parseCampaignAudienceCsv(`email\n${rows.join('\n')}`)).toEqual({
      isValid: false,
      error: 'tooManyRows',
    });
  });

  it('refuses a file over the size limit', () => {
    const content = `email\n${'a'.repeat(CAMPAIGN_AUDIENCE_LIMITS.csvMaxBytes)}`;

    expect(parseCampaignAudienceCsv(content)).toEqual({
      isValid: false,
      error: 'tooLarge',
    });
  });
});
