import { useState } from 'react';
import {
  Block,
  Button,
  Column,
  Columns,
  Container,
  Divider,
  Hero,
  Navbar,
  Paragraph,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { SaveTheDate } from './scenes/save-the-date';

/** The menu's items, each pointing at its section of the page. */
const menu = [
  { label: 'home', href: '#hero' },
  { label: 'about', href: '#users-feed' },
  { label: 'features', href: '#features' },
  { label: 'contact', href: '#contact' },
];

const offers = [
  'Lorem ipsum dolor sit amet',
  'Augue mauris augue neque gravida in',
  'Faucibus pulvinar elementum integer',
  'Faucibus purus in massa tempor nec',
  'Ante metus dictum at tempor commodo',
];

/** The hero: the navbar, the opening lines and the save-the-date picture. */
function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <Hero id="hero" size="medium">
      <Hero.Head>
        <Navbar>
          <Container>
            <Navbar.Brand>
              <Navbar.Item href="#hero">
                {/* From the site's base, so the logo still loads when the
                    page is served under a path of its own. */}
                <img
                  src={`${import.meta.env.BASE_URL}img/logo.svg`}
                  width={30}
                  height={30}
                  alt="Home"
                />
              </Navbar.Item>
              <Navbar.Item>
                <h3 className="is-size-4">Wedding Planner</h3>
              </Navbar.Item>
              <Navbar.Burger
                active={menuOpen}
                onClick={() => setMenuOpen(open => !open)}
              />
            </Navbar.Brand>
            <Navbar.Menu active={menuOpen}>
              <Navbar.End>
                {menu.map(item => (
                  <Navbar.Item
                    key={item.label}
                    href={item.href}
                    textSize="6"
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Navbar.Item>
                ))}
              </Navbar.End>
            </Navbar.Menu>
          </Container>
        </Navbar>
      </Hero.Head>
      <Hero.Body>
        <Container>
          <Columns>
            <Column>
              <Title>Engaging line</Title>
              <Paragraph textAlignMobile="centered">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
                eiusmod tempor incididunt ut labore et dolore magna aliqua.
                Gravida rutrum quisque non tellus orci ac auctor. Quis enim
                lobortis scelerisque fermentum.
              </Paragraph>
              <Divider className="wedding-rule" />
              <SubTitle as="p" size="3" className="wedding-offers">
                What we offer
              </SubTitle>
              {offers.map(offer => (
                <Paragraph key={offer} textAlignMobile="centered">
                  <i
                    className="fa-solid fa-check wedding-check"
                    aria-hidden="true"
                  />{' '}
                  {offer}
                </Paragraph>
              ))}
              {/* The original scrolled to the steps from every button on the
                  page, with jQuery; this is the one that is meant to. */}
              <Button
                type="button"
                textSize="6"
                isRounded
                className="wedding-learn-more"
                onClick={() =>
                  document.getElementById('features')?.scrollIntoView()
                }
              >
                Learn more
              </Button>
            </Column>
            <Column>
              {/* The invitation the original showed here, now a scene. It is
                  decoration, as the original's image was, so screen readers
                  pass over it. */}
              <Block mb="0" aria-hidden>
                <SaveTheDate />
              </Block>
            </Column>
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default Header;
