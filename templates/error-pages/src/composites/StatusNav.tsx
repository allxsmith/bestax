import { Link as RouterLink } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { SiteNavbar } from '../blocks/site-navbar';
import { Brand } from './Brand';
import { FROM_LINK } from './SubscribeModal';

const LINKS = [
  { label: 'Status', to: '/' },
  { label: 'History', to: '/history' },
];

/** The status site's bar, plain over a page or clear over the band. */
export function StatusNav({ transparent }: { transparent?: boolean }) {
  const subscribe = (
    <Button
      as={RouterLink}
      to="?subscribe=email"
      state={FROM_LINK}
      preventScrollReset
      color={transparent ? 'white' : 'primary'}
    >
      <Icon name="bell" />
      <span>Subscribe</span>
    </Button>
  );
  return (
    <SiteNavbar
      label="Status"
      contained
      transparent={transparent}
      brand={<Brand tag="Status" />}
      links={LINKS}
      touchActions={<SchemeToggle />}
      actions={
        <>
          <SchemeToggle />
          {subscribe}
        </>
      }
    />
  );
}
