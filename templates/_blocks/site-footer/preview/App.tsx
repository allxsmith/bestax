import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Icon, Strong, Theme } from '@allxsmith/bestax-bulma';
import { useColorMode } from './blocks/color-scheme';
import { SiteFooter } from './blocks/site-footer';

function Page() {
  const { mode } = useColorMode();
  return (
    <Theme isRoot colorMode={mode}>
      <SiteFooter
        brand={
          <Strong textSize="5">
            <Icon name="leaf" textColor="primary" /> Fernhill Books
          </Strong>
        }
        about="An invented bookshop on a quiet corner, with a reading room and a café."
        columns={[
          {
            title: 'Shop',
            items: [
              { label: 'New books', to: '/' },
              { label: 'Events', to: '/events' },
              { label: 'About', to: '/about' },
            ],
          },
          {
            title: 'Get in touch',
            items: [
              { label: '12 Mill Lane', icon: 'location-dot' },
              {
                label: 'hello@fernhillbooks.example',
                icon: 'envelope',
                href: 'mailto:hello@fernhillbooks.example',
              },
            ],
          },
        ]}
        copyright="© 2026 Fernhill Books. An invented shop, made for a bestax template."
      />
    </Theme>
  );
}

const router = createMemoryRouter([{ path: '*', Component: Page }]);

// The block on its own, in an invented bookshop's site.
export default function App() {
  return <RouterProvider router={router} />;
}
