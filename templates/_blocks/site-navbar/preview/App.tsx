import { useState } from 'react';
import { createMemoryRouter, Link } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Box,
  Button,
  Container,
  Flex,
  Hero,
  Icon,
  IconButton,
  Modal,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { SiteNavbar } from './blocks/site-navbar';

// `?over=hero` lays the navbar over a dark hero, transparent, as a landing
// page holds it. The browser test reads the current link's colors there.
// `&contained=1` holds it to the hero's Container width. `?brand=long` gives
// it a brand too wide for a phone, which the browser test holds the block to
// giving way to the call button and the burger. `?at=/events/poetry` opens it
// on that page. `?book=dialog` makes the call to action a button that opens a
// dialog, which the browser test closes to see where the keyboard goes.
const query = new URLSearchParams(window.location.search);
const overHero = query.get('over') === 'hero';
const contained = query.get('contained') === '1';
const longBrand = query.get('brand') === 'long';
const bookInDialog = query.get('book') === 'dialog';

function BookButton({ onClick }: { onClick: () => void }) {
  return (
    <Button color="primary" onClick={onClick}>
      <Icon name="ticket" />
      <span>Book a seat</span>
    </Button>
  );
}

function Page() {
  const [booking, setBooking] = useState(false);
  const navbar = (
    <SiteNavbar
      brand={
        longBrand ? (
          <Flex alignItems="center" gap="3">
            <Icon
              name="leaf"
              size="medium"
              bgColor="primary"
              textColor="white"
              radius="rounded"
            />
            <span>
              <Strong display="block" textSize="5">
                Fernhill Books and Coffee
              </Strong>
              <Span display="block" textSize="7" textColor="grey">
                New, used and rare books since 1987
              </Span>
            </span>
          </Flex>
        ) : (
          <Strong textSize="5">
            <Icon name="leaf" textColor="primary" /> Fernhill Books
          </Strong>
        )
      }
      links={[
        { label: 'Shop', to: '/' },
        { label: 'Events', to: '/events', within: '/events/*' },
        { label: 'About', to: '/about' },
        { label: 'Contact', to: '/#contact' },
      ]}
      touchActions={
        <IconButton icon={<Icon name="phone" />} aria-label="Call the shop" />
      }
      actions={
        bookInDialog ? (
          <BookButton onClick={() => setBooking(true)} />
        ) : (
          <Button as={Link} to="/events" color="primary">
            <Icon name="ticket" />
            <span>Book a seat</span>
          </Button>
        )
      }
      transparent={overHero}
      contained={contained}
    />
  );
  if (overHero) {
    return (
      <Hero color="dark">
        <Hero.Head>{navbar}</Hero.Head>
        <Hero.Body>
          <Container>
            <Title as="h1" textSize="4" textColor="white">
              The same navbar over a dark hero
            </Title>
          </Container>
        </Hero.Body>
      </Hero>
    );
  }
  return (
    <>
      {navbar}
      <Section>
        <Container>
          <Title as="h1" textSize="4">
            A site's navbar, with the current page marked
          </Title>
        </Container>
      </Section>
      <Modal
        isActive={booking}
        onClose={() => setBooking(false)}
        aria-label="Book a seat"
      >
        <Modal.Background onClick={() => setBooking(false)} />
        <Modal.Content>
          <Box>Call the shop to book.</Box>
        </Modal.Content>
        <Modal.Close />
      </Modal>
    </>
  );
}

const router = createMemoryRouter([{ path: '*', Component: Page }], {
  initialEntries: [query.get('at') ?? '/'],
});

// The block on its own, in an invented bookshop's site.
export default function App() {
  return <RouterProvider router={router} />;
}
