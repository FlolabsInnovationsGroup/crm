import { buildBrandTemplateBody } from 'src/modules/campaign/utils/build-brand-template-body.util';

const CONTENT_PLACEHOLDER = '{{ template "content" . }}';

describe('buildBrandTemplateBody', () => {
  it('puts the brand name, footer lines and unsubscribe link in the footer', () => {
    const body = buildBrandTemplateBody({
      name: 'RoboCollective',
      footer: '1 Main St, Austin TX\nYou signed up at robocollective.ai.',
    });

    expect(body.split(CONTENT_PLACEHOLDER)).toHaveLength(2);
    expect(body).toContain('{{ UnsubscribeURL }}');
    expect(body).toContain('>RoboCollective<');
    expect(body).toContain(
      '1 Main St, Austin TX<br>\nYou signed up at robocollective.ai.',
    );
    expect(body).not.toMatch(/%BRAND_/);
  });

  it('escapes HTML and Go template syntax in brand texts', () => {
    const body = buildBrandTemplateBody({
      name: '<b>"R&D"</b>',
      footer: "{{ .Subscriber.Email }} it's %BRAND_NAME%",
    });

    expect(body).toContain('&lt;b&gt;&quot;R&amp;D&quot;&lt;/b&gt;');
    expect(body).toContain(
      '&#123;&#123; .Subscriber.Email &#125;&#125; it&#39;s %BRAND_NAME%',
    );
    expect(body).not.toContain('<b>');
    expect(body).not.toContain('{{ .Subscriber.Email }}');
  });
});
