import {
  buildListmonkImportForm,
  buildListmonkImportParams,
} from 'src/modules/campaign/utils/build-listmonk-import-form.util';
import {
  CAMPAIGN_AUDIENCE_CSV_HEADER,
  formatCampaignAudienceCsvLine,
} from 'src/modules/campaign/utils/format-campaign-audience-csv-line.util';

describe('buildListmonkImportParams', () => {
  it('subscribes to the one list and never overwrites existing subscribers', () => {
    expect(buildListmonkImportParams(12)).toEqual({
      mode: 'subscribe',
      subscription_status: 'confirmed',
      delim: ',',
      lists: [12],
      overwrite: false,
      overwrite_userinfo: false,
      overwrite_subscription_status: false,
    });
  });
});

describe('buildListmonkImportForm', () => {
  it('sends params as a JSON string and the file under a .csv name', async () => {
    const form = buildListmonkImportForm({
      listId: 12,
      file: new Blob(['email,name\n'], { type: 'text/csv' }),
      fileName: 'crm-audience-12.csv',
    });
    const file = form.get('file');

    expect(JSON.parse(String(form.get('params')))).toMatchObject({
      mode: 'subscribe',
      lists: [12],
      overwrite: false,
    });
    expect(file).toBeInstanceOf(File);
    expect((file as File).name).toBe('crm-audience-12.csv');
    expect(await (file as File).text()).toBe('email,name\n');
  });
});

describe('formatCampaignAudienceCsvLine', () => {
  it('writes the header Listmonk expects and escapes values', () => {
    expect(CAMPAIGN_AUDIENCE_CSV_HEADER).toBe('email,name\n');
    expect(
      formatCampaignAudienceCsvLine({ email: 'ada@example.com', name: 'Ada' }),
    ).toBe('ada@example.com,Ada\n');
    expect(
      formatCampaignAudienceCsvLine({
        email: 'ada@example.com',
        name: 'Lovelace, "Ada"',
      }),
    ).toBe('ada@example.com,"Lovelace, ""Ada"""\n');
  });
});
