import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { TintedIconTile } from 'twenty-ui/components/data-display';
import { Section } from 'twenty-ui/components/layout';
import {
  IconChevronDown,
  IconChevronUp,
  IconListDetails,
  IconMail,
  IconRefresh,
  IconSend,
  IconSignature,
  IconWorldWww,
  type IconComponent,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledList = styled.ol`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  list-style: none;
  margin: 0;
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledStep = styled.li`
  align-items: flex-start;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledStepText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledStepTitle = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledStepLine = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  line-height: ${themeCssVariables.text.lineHeight.lg};
`;

type SettingsSendingDomainSetupGuideProps = {
  isOpenByDefault: boolean;
};

export const SettingsSendingDomainSetupGuide = ({
  isOpenByDefault,
}: SettingsSendingDomainSetupGuideProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [isOpen, setIsOpen] = useState(isOpenByDefault);

  const steps: { Icon: IconComponent; title: string; lines: string[] }[] = [
    {
      Icon: IconWorldWww,
      title: t`Add the domain`,
      lines: [
        t`Under Add a domain, type the brand's domain (for example yourbrand.com) and press Add domain. Its DNS records appear in a few seconds.`,
      ],
    },
    {
      Icon: IconListDetails,
      title: t`Add the DNS records where the domain is managed`,
      lines: [
        t`For every row marked Not found, add a record with exactly the Type, Name and Value shown. Click a field to copy it.`,
        t`If the domain already has an SPF record (a TXT record starting with v=spf1), edit that record and replace its value with the Value shown in the table (it keeps your existing entries). Never add a second SPF record.`,
        t`If people already send email from this domain (Google Workspace, Microsoft 365…) and it has no SPF record yet, ask an administrator before adding the SPF row.`,
        t`At Dynadot (the domain shows Open Dynadot): My Domains > Manage Domains, tick the domain, then Action > DNS Settings. If Name is @, add a TXT row under Domain Record and leave the host out. Otherwise add a TXT row under Subdomain Record with Name in the Subdomain field. Change nothing else, then press Save Settings.`,
      ],
    },
    {
      Icon: IconRefresh,
      title: t`Check the DNS`,
      lines: [
        t`Press Check DNS at the top of the page. Changes take a few minutes, up to an hour. Wait until the domain shows Verified and every row shows Found.`,
      ],
    },
    {
      Icon: IconMail,
      title: t`Add a sender`,
      lines: [
        t`Under Senders, fill Sender name (for example "Yourbrand HR"), Sender address (hr@yourbrand.com) and Reply-to mailbox (a mailbox someone reads that is connected to the Team inbox), then press Add sender.`,
      ],
    },
    {
      Icon: IconSignature,
      title: t`Set the brand`,
      lines: [
        t`In "Brand for yourbrand.com" under the domain, enter the brand name and a footer with the company's postal address and why people get these emails, then press Save brand. Marketing emails must include a postal address by law (CAN-SPAM).`,
      ],
    },
    {
      Icon: IconSend,
      title: t`Test before sending`,
      lines: [
        t`Create a campaign from this sender, press Send test to send it to yourself, and check the footer, the links and Unsubscribe. Then start with a small audience from the Audiences section on the Campaigns page.`,
      ],
    },
  ];

  return (
    <Section.Root>
      <Collapsible.Root open={isOpen} onOpenChange={setIsOpen}>
        <Section.Header
          title={t`How to set up a brand domain`}
          description={t`Follow these steps in order for each new brand.`}
          actions={
            <Collapsible.Trigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  startIcon={isOpen ? <IconChevronUp /> : <IconChevronDown />}
                />
              }
            >
              {isOpen ? t`Hide steps` : t`Show steps`}
            </Collapsible.Trigger>
          }
        />
        <Collapsible.Panel>
          <Card.Root rounded fullWidth>
            <Card.Content>
              <StyledList role="list">
                {steps.map(({ Icon, title, lines }, index) => (
                  <StyledStep key={title}>
                    <TintedIconTile icon={<Icon size={theme.icon.size.md} />} />
                    <StyledStepText>
                      <StyledStepTitle>{`${index + 1}. ${title}`}</StyledStepTitle>
                      {lines.map((line) => (
                        <StyledStepLine key={line}>{line}</StyledStepLine>
                      ))}
                    </StyledStepText>
                  </StyledStep>
                ))}
              </StyledList>
            </Card.Content>
          </Card.Root>
        </Collapsible.Panel>
      </Collapsible.Root>
    </Section.Root>
  );
};
