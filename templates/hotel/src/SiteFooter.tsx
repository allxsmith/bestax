import { Fragment, type FormEvent } from 'react';
import {
  Button,
  Column,
  Columns,
  Container,
  Content,
  Control,
  Field,
  Hero,
  Icon,
  InputBase,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';

/**
 * The brand colors come from bulma-social (imported in main.tsx): its
 * modifiers style Bulma's `.button`, which `Button` renders, so they go on it
 * through `className`. Put the hotel's own pages in the addresses.
 */
const social = [
  {
    name: 'Facebook',
    className: 'is-facebook',
    icon: 'facebook-f',
    href: 'https://www.facebook.com/your-hotel',
  },
  {
    name: 'Foursquare',
    className: 'is-foursquare',
    icon: 'foursquare',
    href: 'https://foursquare.com/your-hotel',
  },
  {
    name: 'Twitter',
    className: 'is-twitter',
    icon: 'twitter',
    href: 'https://x.com/your-hotel',
  },
  {
    name: 'LinkedIn',
    className: 'is-linkedin',
    icon: 'linkedin-in',
    href: 'https://www.linkedin.com/company/your-hotel',
  },
];

/** The sign-up stays on the page; send the address from here. */
function handleSubscribe(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
}

/** The newsletter, the social links and the address, then the credit. */
function SiteFooter() {
  return (
    <Hero as="footer" className="hotel-footer">
      <Hero.Body>
        <Container>
          <Columns>
            <Column size="4">
              <Content>
                <Title size="6" textColor="white">
                  NEWSLETTER
                </Title>
                <p>We love to share new offers and exclusive promotions</p>
                <form action="#" method="POST" onSubmit={handleSubscribe}>
                  <Field hasAddons className="hotel-newsletter">
                    <Control isExpanded>
                      <InputBase
                        type="email"
                        name="email"
                        placeholder="Enter your email address"
                        aria-label="Email address"
                      />
                    </Control>
                    <Control>
                      <Button type="submit" aria-label="Subscribe">
                        <Icon name="paper-plane" />
                      </Button>
                    </Control>
                  </Field>
                </form>
              </Content>
            </Column>
            <Column size="4" textAlign="centered">
              <Content>
                <div>
                  <Title size="6" textColor="white">
                    SOCIAL MEDIA
                  </Title>
                  <p>Follow the Bulma Hotels on social media</p>
                  {social.map(brand => (
                    <Fragment key={brand.name}>
                      <Button
                        as="a"
                        size="medium"
                        className={brand.className}
                        href={brand.href}
                        aria-label={brand.name}
                      >
                        <Icon
                          name={brand.icon}
                          variant="brands"
                          features="fa-lg"
                        />
                      </Button>{' '}
                    </Fragment>
                  ))}
                </div>
              </Content>
            </Column>
            <Column size="4">
              <Content>
                <Title size="6" textColor="white">
                  ADDRESS
                </Title>
                <Paragraph m="0">Reach the destination safely</Paragraph>
                <Paragraph m="0">
                  Street 21 - Kifisia - 99999 - Athens Greece
                </Paragraph>
                <div>
                  <i className="fa fa-phone-flip" aria-hidden="true" /> &nbsp;{' '}
                  <span>Phone Number</span> &nbsp;{' '}
                  <Link href="tel:+302109999999">+210 9999999</Link>
                </div>
              </Content>
            </Column>
          </Columns>
        </Container>
      </Hero.Body>
      <Hero.Foot>
        <Container textAlign="centered">
          <Paragraph>
            &copy; 2020 - Bulma Hotel. All rights reserved. <br />
            <Link href="https://github.com/aldi?utm_source=Github">
              Designed with{' '}
              <i className="fa fa-heart fa-fw hotel-heart" aria-hidden="true" />{' '}
              by aldi
            </Link>
          </Paragraph>
        </Container>
      </Hero.Foot>
    </Hero>
  );
}

export default SiteFooter;
