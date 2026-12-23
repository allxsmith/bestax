import { Container, Hero, Link } from '@allxsmith/bestax-bulma';

function SiteFooter() {
  return (
    <Hero.Foot as="footer" pb="2" className="on-scene">
      <Container textAlign="centered">
        <Link
          textSize="7"
          href="https://www.aldi.st?utm_source=Github&utm_medium=bulma-login-template"
        >
          Designed with{' '}
          <i
            className="fa-solid fa-heart fa-xs has-text-danger"
            aria-hidden="true"
          />{' '}
          by aldi
        </Link>
      </Container>
    </Hero.Foot>
  );
}

export default SiteFooter;
