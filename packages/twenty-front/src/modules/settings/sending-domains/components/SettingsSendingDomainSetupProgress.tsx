import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { IconCheck, IconX } from 'twenty-ui/icon';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { Status } from 'twenty-ui/primitives/data-display';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import {
  type SendingDomain,
  type SendingSender,
} from '@/settings/sending-domains/types/SendingDomain';
import { getSendingDomainSetupProgress } from '@/settings/sending-domains/utils/getSendingDomainSetupProgress';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledSteps = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const StyledStepContent = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledHint = styled.span`
  color: ${themeCssVariables.font.color.secondary};
`;

type SettingsSendingDomainSetupProgressProps = {
  sendingDomain: SendingDomain;
  senders: SendingSender[];
  brand: SendingBrand | null;
  isBrandStepShown: boolean;
};

export const SettingsSendingDomainSetupProgress = ({
  sendingDomain,
  senders,
  brand,
  isBrandStepShown,
}: SettingsSendingDomainSetupProgressProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { isDnsVerified, hasSender, hasBrand } = getSendingDomainSetupProgress({
    sendingDomain,
    senders,
    brand,
  });
  const domain = sendingDomain.domain;

  const steps = [
    {
      label: t`DNS`,
      isDone: isDnsVerified,
      hint:
        sendingDomain.status === 'preparing'
          ? t`DNS: the records appear in a few seconds. Then add them where the domain is managed.`
          : t`DNS: add the records marked Not found below, then press Check DNS.`,
    },
    {
      label: t`Sender`,
      isDone: hasSender,
      hint: t`Sender: under Senders, add one with an address on this domain, such as hr@${domain}.`,
    },
    ...(isBrandStepShown
      ? [
          {
            label: t`Brand`,
            isDone: hasBrand,
            hint: t`Brand: fill in the brand name and footer below, then press Save brand.`,
          },
        ]
      : []),
  ];

  return (
    <StyledContainer>
      <StyledSteps>
        <StyledLabel>{t`Setup`}</StyledLabel>
        {steps.map((step) => (
          <Status key={step.label} color={step.isDone ? 'green' : 'orange'}>
            <StyledStepContent>
              {step.isDone ? (
                <IconCheck size={theme.icon.size.sm} aria-hidden />
              ) : (
                <IconX size={theme.icon.size.sm} aria-hidden />
              )}
              {step.label}
              <VisuallyHidden>
                {step.isDone ? t`Done` : t`To do`}
              </VisuallyHidden>
            </StyledStepContent>
          </Status>
        ))}
      </StyledSteps>
      {steps
        .filter((step) => !step.isDone)
        .map((step) => (
          <StyledHint key={step.label}>{step.hint}</StyledHint>
        ))}
    </StyledContainer>
  );
};
