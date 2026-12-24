import { Link as RouterLink, Outlet } from 'react-router';
import {
  Box,
  Container,
  Flex,
  IconText,
  Link,
  Span,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { signUps } from '../data/store';

/**
 * The strip above every signed-in page: who is signed in, and where an admin
 * goes from here. The score entry is the one admin page this template
 * builds, so the other links open the public pages an admin works from.
 */
export function AdminLayout() {
  const session = useSession();
  const waiting = signUps.use().length;
  return (
    <>
      <nav aria-label="League admin">
        <Box
          bgColor="warning"
          backgroundColorShade="soft"
          shadow="shadowless"
          radius="radiusless"
          mb="0"
          py="3"
        >
          <Container>
            <Flex
              justifyContent="space-between"
              alignItems="center"
              flexWrap="wrap"
              gap="3"
            >
              <IconText
                iconProps={{ name: 'user-shield' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                <span>
                  League admin · <Strong>{session?.user.name}</Strong>
                </span>
              </IconText>
              <Flex gap="4" flexWrap="wrap" alignItems="center" textSize="7">
                <Link
                  as={RouterLink}
                  to="/admin"
                  aria-current="page"
                  textWeight="bold"
                  textColor="inherit"
                >
                  Score entry
                </Link>
                <Link as={RouterLink} to="/schedule" textColor="inherit">
                  Schedule
                </Link>
                <Link as={RouterLink} to="/teams" textColor="inherit">
                  Teams
                </Link>
                <Flex alignItems="center" gap="1">
                  <Link as={RouterLink} to="/join" textColor="inherit">
                    Sign-ups
                  </Link>
                  <Tag isRounded color="warning">
                    {waiting}
                    <Span visibility="sr-only"> saved in this browser</Span>
                  </Tag>
                </Flex>
                <Link
                  as={RouterLink}
                  to="/admin/account/security"
                  textColor="inherit"
                >
                  Your account
                </Link>
              </Flex>
            </Flex>
          </Container>
        </Box>
      </nav>
      <Outlet />
    </>
  );
}
