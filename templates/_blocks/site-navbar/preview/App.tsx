import { createMemoryRouter, Link } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import {
  Button,
  Container,
  Icon,
  IconButton,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { SiteNavbar } from './blocks/site-navbar';

function Page() {
  return (
    <>
      <SiteNavbar
        brand={
          <Strong textSize="5">
            <Icon name="leaf" textColor="primary" /> Fernhill Books
          </Strong>
        }
        links={[
          { label: 'Shop', to: '/' },
          { label: 'Events', to: '/events' },
          { label: 'About', to: '/about' },
          { label: 'Contact', to: '/#contact' },
        ]}
        touchActions={
          <IconButton icon={<Icon name="phone" />} aria-label="Call the shop" />
        }
        actions={
          <Button as={Link} to="/events" color="primary">
            <Icon name="ticket" />
            <span>Book a seat</span>
          </Button>
        }
      />
      <Section>
        <Container>
          <Title as="h1" textSize="4">
            A site's navbar, with the current page marked
          </Title>
        </Container>
      </Section>
    </>
  );
}

const router = createMemoryRouter([{ path: '*', Component: Page }]);

// The block on its own, in an invented bookshop's site.
export default function App() {
  return <RouterProvider router={router} />;
}
