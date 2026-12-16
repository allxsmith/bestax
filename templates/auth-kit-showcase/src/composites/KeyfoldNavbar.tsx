import { Link } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Span,
  Stack,
  Strong,
} from '@allxsmith/bestax-bulma';
import { authConfig, useSession } from '../blocks/auth-kit';
import { SchemeToggle } from '../blocks/color-scheme';
import { SiteNavbar } from '../blocks/site-navbar';
import { NAV } from '../content';
import { Brand } from './Brand';
import { useDemoAction } from './useDemoAction';

/**
 * The navbar over the night hero: the sections, the scheme toggle, and the
 * way in, or the account and the app once signed in. The bar's own buttons
 * show from the desktop up. Below it they sit in the burger's menu, full
 * width under the sections, with who is signed in.
 */
export function KeyfoldNavbar() {
  const session = useSession();
  const user = session?.user;
  const demo = useDemoAction();

  const bar = user ? (
    <>
      <Avatar
        name={user.name}
        size="32x32"
        color="white"
        aria-label={`Signed in as ${user.name}`}
        title={`Signed in as ${user.name}`}
      />
      <Button as={Link} to={authConfig.signedInPath} color="white">
        <Icon name="table-columns" />
        <span>Open the app</span>
      </Button>
    </>
  ) : (
    <>
      <Button as={Link} to="/sign-in" color="white" isOutlined>
        <Icon name="right-to-bracket" />
        <span>Sign in</span>
      </Button>
      <Button as={Link} to="/sign-up" color="white">
        <Icon name="user-plus" />
        <span>Create an account</span>
      </Button>
    </>
  );

  const menu = (
    <Stack gap="3" flexGrow="1">
      <Divider my="0" />
      {user && (
        <Flex alignItems="center" gap="2">
          <Avatar name={user.name} size="32x32" color="primary" aria-hidden />
          <Block mb="0">
            <Strong display="block">{user.name}</Strong>
            {/* The menu takes the dark hero's colors, so a light grey reads on it. */}
            <Paragraph textSize="7" textColor="grey-lighter">
              {user.email}
            </Paragraph>
          </Block>
        </Flex>
      )}
      {user ? (
        <>
          <Button
            as={Link}
            to={authConfig.signedInPath}
            color="primary"
            isFullwidth
          >
            <Icon name="table-columns" />
            <span>Open the app</span>
          </Button>
          <Button
            isFullwidth
            isLoading={demo.isRunning('sign-out')}
            isDisabled={demo.busy}
            onClick={() => demo.run('sign-out')}
          >
            <Icon name="right-from-bracket" />
            <span>Sign out</span>
          </Button>
        </>
      ) : (
        <>
          <Button as={Link} to="/sign-up" color="primary" isFullwidth>
            <Icon name="user-plus" />
            <span>Create an account</span>
          </Button>
          <Button as={Link} to="/sign-in" isFullwidth>
            <Icon name="right-to-bracket" />
            <span>Sign in</span>
          </Button>
        </>
      )}
    </Stack>
  );

  return (
    <SiteNavbar
      transparent
      contained
      brand={<Brand inverted />}
      links={NAV}
      touchActions={<SchemeToggle isInverted />}
      actions={
        <>
          {/* Beside the burger below the desktop, so only here from it up. */}
          <Span visibilityTouch="hidden">
            <SchemeToggle isInverted />
          </Span>
          <Flex visibilityTouch="hidden" alignItems="center" gap="2">
            {bar}
          </Flex>
          <Block visibilityDesktop="hidden" mb="0" flexGrow="1">
            {menu}
          </Block>
        </>
      }
    />
  );
}
