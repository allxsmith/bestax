import { Fragment } from 'react';
import {
  Block,
  Column,
  Columns,
  Container,
  Hero,
  Link,
  Paragraph,
} from '@allxsmith/bestax-bulma';

// Give each an href once its page is there.
const LINKS: { label: string; href?: string }[] = [
  { label: 'About us' },
  { label: 'Our story' },
  { label: 'Post a listing', href: '#landlords' },
  { label: 'Contact us' },
];

/** The footer: the Bulma credit, the site links and the fine print. */
function SiteFooter() {
  return (
    <Hero as="footer" size="small" color="light">
      <Hero.Body>
        <Container textAlign="centered">
          {/* A text link where the original shows Bulma's "made with Bulma"
              badge, a trademark the port draws no copy of. */}
          <Paragraph>
            <Link
              href="https://bulma.io"
              textWeight="semibold"
              textColor="dark"
            >
              Made with Bulma
            </Link>
          </Paragraph>
          <Columns className="rent-links">
            <Column textColor="grey-light">
              <nav aria-label="Site">
                {LINKS.map(({ label, href }) => (
                  <Fragment key={label}>
                    <Link
                      href={href}
                      textColor="primary"
                      colorShade="on-scheme"
                    >
                      {label}
                    </Link>{' '}
                    &bull;{' '}
                  </Fragment>
                ))}
              </nav>
            </Column>
          </Columns>
          <Block textColor="grey-light" textSize="7" className="rent-terms">
            Rent Template 2020 &copy; aldi
            <br />
            <Link textColor="primary" colorShade="on-scheme">
              Terms of use
            </Link>{' '}
            and{' '}
            <Link textColor="primary" colorShade="on-scheme">
              Privacy policy
            </Link>
            .{' '}
            <Link textColor="primary" colorShade="on-scheme">
              Fair Housing
            </Link>
          </Block>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default SiteFooter;
