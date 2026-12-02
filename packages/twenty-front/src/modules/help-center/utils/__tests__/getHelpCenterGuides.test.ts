import { HELP_CENTER_AREAS } from '@/help-center/constants/HelpCenterAreas';
import { HELP_CENTER_PAGE_GUIDE_IDS } from '@/help-center/constants/HelpCenterPageGuideIds';
import { getHelpCenterGuides } from '@/help-center/utils/getHelpCenterGuides';

describe('getHelpCenterGuides', () => {
  const guides = getHelpCenterGuides();
  const guideIds = guides.map((guide) => guide.id);

  it('gives every guide a unique, URL-safe id', () => {
    expect(new Set(guideIds).size).toBe(guideIds.length);
    guideIds.forEach((guideId) =>
      expect(guideId).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    );
  });

  it.each(Object.entries(HELP_CENTER_PAGE_GUIDE_IDS))(
    'has the guide the %s page links to',
    (_page, guideId) => {
      expect(guideIds).toContain(guideId);
    },
  );

  it('covers every area', () => {
    const areas = new Set(guides.map((guide) => guide.area));

    expect([...areas].sort()).toEqual([...HELP_CENTER_AREAS].sort());
  });

  it.each(guideIds)(
    'gives %s a summary, steps and an "If something goes wrong" section',
    (guideId) => {
      const guide = guides.find(({ id }) => id === guideId);

      expect(guide?.summary).not.toBe('');
      expect(guide?.steps.length).toBeGreaterThan(0);
      expect(guide?.troubleshooting.length).toBeGreaterThan(0);
    },
  );

  it('warns against changing live application forms', () => {
    const formGuides = guides.filter((guide) => guide.area === 'FORMS');

    formGuides.forEach((guide) =>
      expect(guide.warning).toContain(
        'Never delete, edit or unpublish a live application form',
      ),
    );
  });
});
