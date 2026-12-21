import { Link as RouterLink } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { SiteNavbar } from '../blocks/site-navbar';
import { SITE } from '../content';
import { Brand } from './Brand';

/** An error page's bar: the brand, the way to the status page, and help. */
export function ErrorNav() {
  return (
    <SiteNavbar
      contained
      brand={<Brand />}
      links={[{ label: 'Status', to: '/' }]}
      touchActions={<SchemeToggle />}
      actions={
        <>
          <SchemeToggle />
          <Button as="a" href={`mailto:${SITE.support}`}>
            <Icon name="life-ring" />
            <span>Help</span>
          </Button>
        </>
      }
    />
  );
}
