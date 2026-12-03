import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import {
  type SendingDomain,
  type SendingSender,
} from '@/settings/sending-domains/types/SendingDomain';
import { getSendingDomainSetupProgress } from '@/settings/sending-domains/utils/getSendingDomainSetupProgress';

const buildSendingDomain = (
  status: SendingDomain['status'],
  domain = 'yourbrand.com',
): SendingDomain => ({
  domain,
  status,
  isFixed: false,
  dnsProvider: null,
  records: [],
});

const buildSender = (email: string): SendingSender => ({
  name: 'Yourbrand HR',
  email,
  replyTo: 'hr@flolabsinnovations.com',
  canReceiveReplies: true,
});

const brand: SendingBrand = {
  domain: 'yourbrand.com',
  name: 'Yourbrand',
  footer: '1 Main Street. You applied to Yourbrand.',
  defaultSenderEmail: null,
  defaultReplyTo: null,
};

describe('getSendingDomainSetupProgress', () => {
  it('marks every step done for a verified domain with a sender and a brand', () => {
    expect(
      getSendingDomainSetupProgress({
        sendingDomain: buildSendingDomain('verified'),
        senders: [buildSender('hr@yourbrand.com')],
        brand,
      }),
    ).toEqual({ isDnsVerified: true, hasSender: true, hasBrand: true });
  });

  it('marks every step to do for a new domain', () => {
    expect(
      getSendingDomainSetupProgress({
        sendingDomain: buildSendingDomain('pending'),
        senders: [],
        brand: null,
      }),
    ).toEqual({ isDnsVerified: false, hasSender: false, hasBrand: false });
  });

  it.each(['preparing', 'pending'] as const)(
    'treats a %s domain as DNS not done',
    (status) => {
      expect(
        getSendingDomainSetupProgress({
          sendingDomain: buildSendingDomain(status),
          senders: [],
          brand: null,
        }).isDnsVerified,
      ).toBe(false);
    },
  );

  it('ignores senders on other domains and subdomains', () => {
    expect(
      getSendingDomainSetupProgress({
        sendingDomain: buildSendingDomain('verified'),
        senders: [
          buildSender('hr@flolabsinnovations.com'),
          buildSender('news@news.yourbrand.com'),
        ],
        brand: null,
      }).hasSender,
    ).toBe(false);
  });

  it('ignores a sender on the parent domain of a subdomain', () => {
    expect(
      getSendingDomainSetupProgress({
        sendingDomain: buildSendingDomain('verified', 'news.yourbrand.com'),
        senders: [buildSender('hr@yourbrand.com')],
        brand: null,
      }).hasSender,
    ).toBe(false);
  });

  it('matches a sender address regardless of letter case', () => {
    expect(
      getSendingDomainSetupProgress({
        sendingDomain: buildSendingDomain('verified'),
        senders: [buildSender('HR@YourBrand.com')],
        brand: null,
      }).hasSender,
    ).toBe(true);
  });
});
