import { Outlet } from 'react-router';
import { Container, Section } from '@allxsmith/bestax-bulma';

/** The auth kit's account pages, in the site's own column. */
export function AccountPages() {
  return (
    <Section>
      <Container>
        <Outlet />
      </Container>
    </Section>
  );
}
