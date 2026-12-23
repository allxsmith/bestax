import { Container, Hero, Link, Paragraph } from '@allxsmith/bestax-bulma';

/** The original's credit, kept where it was. */
function SiteFooter() {
  return (
    <Hero.Foot>
      <Container textAlign="centered" pb="1">
        <Paragraph className="soon-credit">
          <Link
            href="https://github.com/aldi"
            target="_blank"
            rel="noopener noreferrer"
          >
            Designed with <i className="fa fa-heart fa-fw" aria-hidden="true" />{' '}
            by aldi
          </Link>
        </Paragraph>
      </Container>
    </Hero.Foot>
  );
}

export default SiteFooter;
