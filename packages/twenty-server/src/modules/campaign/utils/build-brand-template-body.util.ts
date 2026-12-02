import { escapeHtml } from 'src/engine/core-modules/emailing-domain/utils/escape-html.util';
import { BRAND_TEMPLATE_BODY } from 'src/modules/campaign/constants/brand-template-body.constant';
import { type SendingBrand } from 'src/modules/sending-domain/types/sending-brand.type';

// Braces are escaped too: Listmonk parses the body as a Go template, so a
// literal "{{" in a brand text would otherwise run as template code.
export const escapeBrandTemplateText = (value: string): string =>
  escapeHtml(value).replace(/[{}]/g, (brace) =>
    brace === '{' ? '&#123;' : '&#125;',
  );

export const buildBrandTemplateBody = ({
  name,
  footer,
}: Pick<SendingBrand, 'name' | 'footer'>): string => {
  const brandTexts = {
    NAME: escapeBrandTemplateText(name),
    FOOTER: footer.split('\n').map(escapeBrandTemplateText).join('<br>\n'),
  };

  // One pass, so a brand text that contains a placeholder is never expanded.
  return BRAND_TEMPLATE_BODY.replace(
    /%BRAND_(NAME|FOOTER)%/g,
    (_placeholder, key: keyof typeof brandTexts) => brandTexts[key],
  );
};
