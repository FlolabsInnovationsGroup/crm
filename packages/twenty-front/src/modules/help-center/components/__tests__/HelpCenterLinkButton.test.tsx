import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { HelpCenterLinkButton } from '@/help-center/components/HelpCenterLinkButton';

describe('HelpCenterLinkButton', () => {
  it('links to the guide for the page', () => {
    render(
      <I18nProvider i18n={i18n}>
        <MemoryRouter>
          <HelpCenterLinkButton guideId="campaigns-create" />
        </MemoryRouter>
      </I18nProvider>,
    );

    expect(
      screen.getByRole('link', { name: 'How to use this page' }),
    ).toHaveAttribute('href', '/help/campaigns-create');
  });
});
