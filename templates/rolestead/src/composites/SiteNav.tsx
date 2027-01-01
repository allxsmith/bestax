import { Form, Link, useNavigate, useHref } from 'react-router';
import { Avatar, Button, Flex, Icon, Span } from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { SchemeToggle } from '../blocks/color-scheme';
import { SavedCount, useSaved } from '../blocks/saved-items';
import { SiteNavbar } from '../blocks/site-navbar';
import { savedJobs } from '../stores';
import { Brand } from './Brand';

const LINKS = [
  { label: 'Find jobs', to: '/jobs' },
  { label: 'Companies', to: '/companies' },
  { label: 'For employers', to: '/post' },
];

/**
 * The navbar: the pages, the count of saved jobs, and the way in, or the
 * account and the way out once signed in. `overHero` lays it on the home
 * page's night sky.
 */
export function SiteNav({ overHero }: { overHero?: boolean }) {
  const user = useSession()?.user;
  const saved = useSaved(savedJobs);
  const navigate = useNavigate();
  const savedHref = useHref('/saved');
  const links = user
    ? [
        ...LINKS.slice(0, 2),
        { label: 'My applications', to: '/applications' },
        LINKS[2],
      ]
    : LINKS;
  const count = (
    <SavedCount
      count={saved.count}
      label="Saved jobs"
      href={savedHref}
      icon="bookmark"
      isInverted={overHero}
      onNavigate={() => void navigate('/saved')}
    />
  );
  return (
    <SiteNavbar
      contained
      transparent={overHero}
      brand={<Brand inverted={overHero} />}
      links={links}
      touchActions={
        <Flex alignItems="center" gap="0.5">
          {count}
          <SchemeToggle isInverted={overHero} />
        </Flex>
      }
      actions={
        <>
          <Flex visibilityTouch="hidden" alignItems="center" gap="0.5">
            {count}
            <SchemeToggle isInverted={overHero} />
          </Flex>
          {user ? (
            <>
              <Button as={Link} to="/account/security" color="ghost">
                <Avatar
                  name={user.name}
                  size="32x32"
                  color="primary"
                  aria-hidden
                />
                <Span ml="2" textColor={overHero ? 'white' : 'inherit'}>
                  {user.name.split(' ')[0]}
                </Span>
              </Button>
              <Form method="post" action="/sign-out">
                <Button type="submit">
                  <Icon name="right-from-bracket" />
                  <span>Sign out</span>
                </Button>
              </Form>
            </>
          ) : (
            <>
              <Button
                as={Link}
                to="/sign-in"
                color={overHero ? 'white' : undefined}
                isOutlined={overHero}
              >
                <Icon name="right-to-bracket" />
                <span>Sign in</span>
              </Button>
              <Button
                as={Link}
                to="/post"
                color={overHero ? 'white' : 'primary'}
              >
                <Icon name="plus" />
                <span>Post a job</span>
              </Button>
            </>
          )}
        </>
      }
    />
  );
}
