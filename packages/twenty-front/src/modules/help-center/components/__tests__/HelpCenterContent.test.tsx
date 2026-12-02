import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { HelpCenterContent } from '@/help-center/components/HelpCenterContent';

const renderAt = (path: string) =>
  render(
    <I18nProvider i18n={i18n}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/help/:guideId?" element={<HelpCenterContent />} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );

const getGuideList = () => screen.getByRole('navigation', { name: 'Guides' });

describe('HelpCenterContent', () => {
  it('lists the guides grouped by area', () => {
    renderAt('/help');

    const teamInbox = within(getGuideList()).getByRole('region', {
      name: 'Team inbox',
    });

    expect(
      within(teamInbox).getByRole('link', {
        name: 'Read and reply to an email',
      }),
    ).toHaveAttribute('href', '/help/team-inbox-read-and-reply');
    expect(
      within(getGuideList()).getByRole('region', { name: 'Sending domains' }),
    ).toBeInTheDocument();
  });

  it('opens the first guide when none is chosen', () => {
    renderAt('/help');

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'The sidebar and the FloLabs tools',
      }),
    ).toBeInTheDocument();
  });

  it('opens the guide named in the address', () => {
    renderAt('/help/sending-domain-setup');

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Set up a brand sending domain',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'If something goes wrong' }),
    ).toBeInTheDocument();
    expect(
      within(getGuideList()).getByRole('link', {
        name: 'Set up a brand sending domain',
      }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('filters the list as you type', async () => {
    const user = userEvent.setup();

    renderAt('/help');

    await user.type(screen.getByPlaceholderText('Search the guides'), 'SPF');

    const links = within(getGuideList()).getAllByRole('link');

    expect(links.map((link) => link.textContent)).toEqual([
      'Set up a brand sending domain',
    ]);
  });

  it('says so when no guide matches', async () => {
    const user = userEvent.setup();

    renderAt('/help');

    await user.type(screen.getByPlaceholderText('Search the guides'), 'zebra');

    expect(
      screen.getByText('No guide matches your search.'),
    ).toBeInTheDocument();
  });

  it('says so when the guide does not exist', () => {
    renderAt('/help/unknown-guide');

    expect(
      screen.getByText(
        "This guide doesn't exist anymore. Pick one from the list.",
      ),
    ).toBeInTheDocument();
  });
});
