import { validateSendingBrand } from 'src/modules/sending-domain/utils/validate-sending-brand.util';

const CONTEXT = {
  domains: ['news.robocollective.ai', 'news.flobrain.ai'],
  senders: [
    {
      name: 'RoboCollective',
      email: 'hello@news.robocollective.ai',
      replyTo: 'team@robocollective.ai',
    },
    {
      name: 'FloBrain',
      email: 'hello@news.flobrain.ai',
      replyTo: 'team@flobrain.ai',
    },
  ],
};

const INPUT = {
  domain: 'News.RoboCollective.ai',
  name: ' RoboCollective ',
  footer: '1 Main St, Austin TX\r\nYou joined at robocollective.ai.\n',
  defaultSenderEmail: 'Hello@news.robocollective.ai',
  defaultReplyTo: ' Team@RoboCollective.ai ',
};

describe('validateSendingBrand', () => {
  it('normalizes a valid brand', () => {
    expect(validateSendingBrand(INPUT, CONTEXT)).toEqual({
      domain: 'news.robocollective.ai',
      name: 'RoboCollective',
      footer: '1 Main St, Austin TX\nYou joined at robocollective.ai.',
      defaultSenderEmail: 'hello@news.robocollective.ai',
      defaultReplyTo: 'team@robocollective.ai',
    });
  });

  it('allows no default sender or reply-to', () => {
    expect(
      validateSendingBrand(
        { ...INPUT, defaultSenderEmail: '', defaultReplyTo: null },
        CONTEXT,
      ),
    ).toMatchObject({ defaultSenderEmail: null, defaultReplyTo: null });
  });

  it.each([
    [{ domain: 'unknown.example' }, 'Brand domain is not a sending domain'],
    [{ name: '   ' }, 'Invalid brand name'],
    [{ name: 'a'.repeat(101) }, 'Invalid brand name'],
    [{ name: 'Robo\nCollective' }, 'Invalid brand name'],
    [{ footer: '' }, 'Invalid brand footer'],
    [{ footer: 'a'.repeat(501) }, 'Invalid brand footer'],
    [{ footer: 'Address\u0000' }, 'Invalid brand footer'],
    [
      { defaultSenderEmail: 'hello@news.flobrain.ai' },
      'Default sender is not a saved sender',
    ],
    [
      { defaultSenderEmail: 'nobody@news.robocollective.ai' },
      'Default sender is not a saved sender',
    ],
    [{ defaultReplyTo: 'not-an-email' }, 'Invalid default reply-to address'],
  ])('refuses %o', (override, message) => {
    expect(() =>
      validateSendingBrand({ ...INPUT, ...override }, CONTEXT),
    ).toThrow(message);
  });
});
