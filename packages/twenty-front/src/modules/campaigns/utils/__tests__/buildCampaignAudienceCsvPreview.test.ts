import { CAMPAIGN_AUDIENCE_CSV_LIMITS } from '@/campaigns/constants/CampaignAudienceCsvLimits';
import { buildCampaignAudienceCsvPreview } from '@/campaigns/utils/buildCampaignAudienceCsvPreview';

describe('buildCampaignAudienceCsvPreview', () => {
  it('counts valid, duplicate and invalid rows, ignoring blank lines', () => {
    const content =
      'Email,Name\nada@example.com,Ada\n ADA@example.com ,Ada\nnot-an-email,Bob\n\n,\nbob@example.com,Bob\n';

    expect(buildCampaignAudienceCsvPreview(content, content.length)).toEqual({
      isValid: true,
      rowCount: 4,
      validCount: 2,
      duplicateCount: 1,
      invalidRowCount: 1,
      invalidRows: [{ rowNumber: 4, value: 'not-an-email' }],
    });
  });

  it('reads semicolon files, header variants and quoted values', () => {
    const content =
      '\uFEFFFirst name;E-mail address\n"Lovelace; Ada";ada@example.com\n"Multi\nline";bob@example.com\n';

    expect(
      buildCampaignAudienceCsvPreview(content, content.length),
    ).toMatchObject({
      isValid: true,
      rowCount: 2,
      validCount: 2,
      invalidRowCount: 0,
    });
  });

  it('keeps only the first invalid rows as a sample', () => {
    const invalidLines = Array.from(
      { length: 25 },
      (_, index) => `bad-${index}`,
    );
    const content = `email\n${invalidLines.join('\n')}`;
    const preview = buildCampaignAudienceCsvPreview(content, content.length);

    expect(preview).toMatchObject({ invalidRowCount: 25 });
    expect(preview.isValid && preview.invalidRows).toHaveLength(
      CAMPAIGN_AUDIENCE_CSV_LIMITS.invalidRowSampleSize,
    );
  });

  it.each([
    ['', 'empty'],
    ['email\n\n', 'empty'],
    ['name,phone\nAda,1\n', 'missingEmailColumn'],
  ])('refuses %p with %s', (content, error) => {
    expect(buildCampaignAudienceCsvPreview(content, content.length)).toEqual({
      isValid: false,
      error,
    });
  });

  it('refuses files over the size or row limits', () => {
    expect(
      buildCampaignAudienceCsvPreview(
        'email\nada@example.com',
        CAMPAIGN_AUDIENCE_CSV_LIMITS.maxBytes + 1,
      ),
    ).toEqual({ isValid: false, error: 'tooLarge' });

    const rows = Array.from(
      { length: CAMPAIGN_AUDIENCE_CSV_LIMITS.maxRows + 1 },
      (_, index) => `person${index}@example.com`,
    );
    const content = `email\n${rows.join('\n')}`;

    expect(buildCampaignAudienceCsvPreview(content, content.length)).toEqual({
      isValid: false,
      error: 'tooManyRows',
    });
  });
});
