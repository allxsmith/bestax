import { Link, useNavigate, useSubmit } from 'react-router';
import { Avatar, Button, Dropdown, Icon, Span } from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { SiteNavbar } from '../blocks/site-navbar';
import { useGroup } from '../store.ts';
import { Brand } from './Brand.tsx';

/** The navbar's actions: sign in and register, or the family's own menu. */
function Actions({ inverted }: { inverted?: boolean }) {
  const session = useSession();
  const navigate = useNavigate();
  const submit = useSubmit();
  if (!session) {
    return (
      <>
        <Button
          as={Link}
          to="/sign-in"
          displayDesktopOnly="none"
          color={inverted ? 'white' : undefined}
          isOutlined={inverted}
        >
          <Icon name="right-to-bracket" />
          <span>Sign in</span>
        </Button>
        <Button as={Link} to="/register" color={inverted ? 'white' : 'primary'}>
          <Icon name="pen-to-square" displayDesktopOnly="none" />
          <span>Register</span>
        </Button>
      </>
    );
  }
  const { name } = session.user;
  return (
    // The burger's menu closes on any click inside it, so the click that opens
    // this one stays here. A click on one of its items goes on, and closes both.
    <Span
      onClick={event => {
        if (!(event.target as Element).closest('[role="menuitem"]'))
          event.stopPropagation();
      }}
    >
      <Dropdown
        right
        label={
          <Span display="flex" alignItems="center">
            <Avatar name={name} size="24x24" color="primary" aria-hidden />
            <Span textWeight="semibold" ml="2">
              {name.split(' ')[0]}
            </Span>
            <Span visibility="sr-only">, your account</Span>
          </Span>
        }
      >
        <Dropdown.Item as="button" onClick={() => navigate('/family')}>
          <Icon name="house-user" mr="2" />
          Your family
        </Dropdown.Item>
        <Dropdown.Item as="button" onClick={() => navigate('/register')}>
          <Icon name="pen-to-square" mr="2" />
          Register a player
        </Dropdown.Item>
        <Dropdown.Item
          as="button"
          onClick={() => navigate('/account/security')}
        >
          <Icon name="shield-halved" mr="2" />
          Security
        </Dropdown.Item>
        <Dropdown.Divider />
        <Dropdown.Item
          as="button"
          onClick={() => submit(null, { method: 'post', action: '/sign-out' })}
        >
          <Icon name="right-from-bracket" mr="2" />
          Sign out
        </Dropdown.Item>
      </Dropdown>
    </Span>
  );
}

/**
 * The site's navbar. The four season pages follow the age group the visitor
 * last picked, so their links carry it. `transparent` is the home page's,
 * laid over its hero.
 */
export function SiteNav({ transparent }: { transparent?: boolean }) {
  const group = useGroup();
  return (
    <SiteNavbar
      transparent={transparent}
      contained
      className={transparent ? undefined : 'frostmere-redline'}
      brand={<Brand inverted={transparent} compact />}
      links={[
        { label: 'Teams', to: `/teams/${group}` },
        { label: 'Schedule', to: `/schedule/${group}` },
        { label: 'Results', to: `/results/${group}` },
        { label: 'Standings', to: `/standings/${group}` },
        { label: 'Rinks', to: '/rinks' },
        { label: 'Tournaments', to: '/tournaments' },
        { label: 'News', to: '/news' },
      ]}
      actions={<Actions inverted={transparent} />}
    />
  );
}
