import { Container, Hero, Link, Paragraph } from '@allxsmith/bestax-bulma';

/** The credit line at the foot of the page. */
function SiteFooter() {
  return (
    <Hero.Foot as="footer">
      <Container textAlign="centered">
        <Paragraph pb="2" className="event-credit">
          <Link
            href="https://github.com/aldi?utm_source=Github"
            target="_blank"
            rel="noopener noreferrer"
          >
            Designed with{' '}
            <i className="fas fa-heart fa-fw" aria-hidden="true" /> by aldi
          </Link>
        </Paragraph>
      </Container>
    </Hero.Foot>
  );
}

export default SiteFooter;
