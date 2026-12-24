import { useEffect } from 'react';
import { Outlet, useMatches, useNavigate } from 'react-router';
import { Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { SiteFooter } from './blocks/site-footer';
import { Masthead } from './composites/Masthead';
import { Wordmark } from './composites/Wordmark';
import { SECTIONS, SITE } from './content';

/**
 * The browser tab takes the page's title. A page for one story, section
 * or writer names itself with useTitle, so its route's own title, which
 * starts "A ", is left alone here.
 */
function usePageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => (match.handle as { title?: string } | undefined)?.title)
    .filter(Boolean)
    .pop();
  useEffect(() => {
    if (title?.startsWith('A ')) return;
    document.title =
      title && title !== 'Front page'
        ? `${title} - ${SITE.name}`
        : `${SITE.name} - ${SITE.line.toLowerCase()}`;
  }, [title]);
}

/**
 * Pressing "/" anywhere but in a field opens the search page, or goes to its
 * field when it's the page on show, which keeps the search that's there.
 */
function useSearchKey() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The page viewer answers "/" itself while it's open.
      if (event.defaultPrevented) return;
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey)
        return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]'))
        return;
      event.preventDefault();
      const field = document.querySelector<HTMLInputElement>(
        '#main input[type="search"]'
      );
      if (field) {
        field.focus();
        field.select();
      } else void navigate('/search');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
}

/** Every page: the masthead, the page, then the footer. */
export function Layout() {
  const { mode } = useColorMode();
  usePageTitle();
  useSearchKey();
  return (
    <Theme isRoot colorMode={mode}>
      <Masthead />
      <main id="main">
        <Outlet />
      </main>
      <SiteFooter
        brand={<Wordmark small />}
        about={SITE.about}
        columns={[
          {
            title: 'Sections',
            items: SECTIONS.map(section => ({
              label: section.label,
              to: `/sections/${section.id}`,
            })),
          },
          {
            title: 'Inkhollow',
            items: [
              { label: 'Front page', to: '/' },
              { label: 'Search the archive', to: '/search' },
              { label: 'Our writers', to: '/writers/maren-oakes' },
              {
                label: SITE.email,
                href: `mailto:${SITE.email}`,
              },
            ],
          },
          {
            title: 'Reading',
            items: [
              { label: 'The Sunday letter', to: '/#letter' },
              { label: 'Subscribe', to: '/subscribe' },
              { label: 'Audio editions', to: '/sections/audio' },
            ],
          },
        ]}
        copyright={`© 2026 ${SITE.name}. An invented magazine, made for a bestax template.`}
      />
      <ScrollMemory />
    </Theme>
  );
}
