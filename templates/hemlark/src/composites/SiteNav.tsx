import { useState } from 'react';
import { Link, useNavigate, useHref } from 'react-router';
import { Badge, Button, Flex, Icon, IconButton } from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { SavedCount, useSaved } from '../blocks/saved-items';
import { SiteNavbar } from '../blocks/site-navbar';
import { useCart } from '../blocks/store-kit';
import { bag, savedPieces } from '../stores';
import { Brand } from './Brand';
import { SearchDialog } from './SearchDialog';

const LINKS = [
  { label: 'New in', to: '/shop/new' },
  { label: 'Women', to: '/shop/women' },
  { label: 'Men', to: '/shop/men' },
  { label: 'Knitwear', to: '/shop/knitwear' },
  { label: 'Accessories', to: '/shop/accessories' },
  { label: 'Sale', to: '/shop/sale' },
];

/** The shop's navbar: its sections, then search, the account, what is saved and the bag. */
export function SiteNav() {
  const user = useSession()?.user;
  const saved = useSaved(savedPieces);
  const { count } = useCart(bag);
  const navigate = useNavigate();
  const savedHref = useHref('/saved');
  const [searching, setSearching] = useState(false);
  const search = (
    <IconButton
      icon="magnifying-glass"
      color="text"
      aria-label="Search"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={() => setSearching(true)}
    />
  );
  const bagLink = (
    <IconButton
      as={Link}
      to="/bag"
      color="text"
      aria-label={`Bag, ${String(count)} ${count === 1 ? 'item' : 'items'}`}
      icon={
        <Badge content={count} color="primary" invisible={count === 0}>
          <Icon name="bag-shopping" />
        </Badge>
      }
    />
  );
  const account = user ? '/account/orders' : '/sign-in';
  return (
    <>
      <SiteNavbar
        contained
        label="Shop"
        className="shop-navbar"
        brand={<Brand />}
        links={LINKS}
        touchActions={
          <Flex alignItems="center" gap="1">
            {search}
            {bagLink}
          </Flex>
        }
        actions={
          <>
            <Flex visibilityTouch="hidden" alignItems="center" gap="1">
              {search}
              <IconButton
                as={Link}
                to={account}
                color="text"
                icon={<Icon name="user" variant="regular" />}
                aria-label={user ? `Account, ${user.name}` : 'Sign in'}
              />
              <SavedCount
                count={saved.count}
                label="Saved pieces"
                href={savedHref}
                onNavigate={() => void navigate('/saved')}
              />
              {bagLink}
            </Flex>
            <Flex visibilityDesktop="hidden" flexWrap="wrap" gap="2">
              <Button as={Link} to={account}>
                <Icon name="user" />
                <span>{user ? 'Account' : 'Sign in'}</span>
              </Button>
              <Button as={Link} to="/saved">
                <Icon name="heart" />
                <span>Saved ({saved.count})</span>
              </Button>
              <Button as={Link} to="/help">
                <Icon name="circle-question" />
                <span>Help</span>
              </Button>
              <Button as={Link} to="/repairs">
                <Icon name="scissors" />
                <span>Repairs</span>
              </Button>
            </Flex>
          </>
        }
      />
      <SearchDialog open={searching} onOpenChange={setSearching} />
    </>
  );
}
