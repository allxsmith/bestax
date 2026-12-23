import { Span } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { SiteNavbar } from '../blocks/site-navbar';
import { NAV, SITE } from '../content';

export const Wordmark = ({ inverted }: { inverted?: boolean }) => (
  <Span
    fontFamily="secondary"
    textSize="4"
    textColor={inverted ? 'white' : undefined}
  >
    {SITE.name}
  </Span>
);

/** The site's navbar: over the photograph on the home page, plain on the rest. */
export function Navbar({ over }: { over?: boolean }) {
  return (
    <SiteNavbar
      transparent={over}
      contained
      brand={<Wordmark inverted={over} />}
      links={NAV}
      touchActions={<SchemeToggle isInverted={over} />}
      actions={
        <Span visibilityTouch="hidden">
          <SchemeToggle isInverted={over} />
        </Span>
      }
    />
  );
}
