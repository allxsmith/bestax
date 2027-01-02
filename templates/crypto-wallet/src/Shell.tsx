import {
  Link as RouterLink,
  Navigate,
  Outlet,
  useLocation,
} from 'react-router';
import {
  Button,
  Container,
  Flex,
  Icon,
  Loader,
  Paragraph,
  Tabs,
} from '@allxsmith/bestax-bulma';
import { SchemeToggle } from './blocks/color-scheme';
import { PaleNotice } from './blocks/pale-tones';
import { Arrow } from './composites/Arrow.tsx';
import { BottomBar } from './composites/BottomBar.tsx';
import { Mark } from './composites/marks.tsx';
import { Purse } from './composites/Purse.tsx';
import { NARROW, PHONE, useIsUnder } from './composites/useIsUnder.ts';
import { useWork } from './composites/useWork.ts';
import { useDoor } from './purse.tsx';
import { NAME, TABS } from './site.ts';

/** The pages of an open purse: the purse on the left, and the page beside it. */
export function Shell() {
  const { contents, isOpen, isStale, reload, wallet } = useDoor();
  const { pathname, search } = useLocation();
  const { problem, run, running } = useWork();
  const isNarrow = useIsUnder(NARROW);
  const isPhone = useIsUnder(PHONE);
  const isPurse =
    isNarrow && pathname === '/' && !new URLSearchParams(search).has('show');
  const tab = TABS.findIndex(({ to }) => to === pathname);

  if (isOpen === false)
    return (
      <Navigate to="/unlock" replace state={{ from: pathname + search }} />
    );

  const purse = contents && (
    <Purse
      titleAs={isPurse && isPhone ? 'h1' : 'h2'}
      send={
        <Button as={RouterLink} to="/send">
          <Arrow way="out" />
          <span>Send</span>
        </Button>
      }
      receive={
        <Button as={RouterLink} to="/receive" isOutlined>
          <Arrow way="in" />
          <span>Receive</span>
        </Button>
      }
      look={
        <Button as={RouterLink} to="/ask" size="small" color="primary">
          Look
        </Button>
      }
    />
  );

  return (
    <div className="shell">
      <Container as="header">
        <RouterLink to="/" className="brand">
          <Mark />
          {NAME}
        </RouterLink>
        <Flex alignItems="center" gap="1">
          <SchemeToggle />
          <Button
            size="small"
            isLoading={running === 'lock'}
            onClick={() =>
              void run('lock', async () => {
                await wallet.lock();
                await reload();
              })
            }
          >
            <Icon name="lock" size="small" />
            <span>Lock</span>
          </Button>
        </Flex>
      </Container>
      <Container className="sides">
        {!isNarrow && <aside aria-label="Your purse">{purse}</aside>}
        <main id="main" tabIndex={-1}>
          {problem && (
            <PaleNotice color="danger" role="alert" className="stale">
              <span>Your purse is still open. {problem}</span>
            </PaleNotice>
          )}
          {isStale && (
            <PaleNotice color="danger" role="alert" className="stale">
              <span>
                The wallet isn’t answering
                {contents && ', so these figures are from before'}.
              </span>
              <Button size="small" onClick={() => void reload()}>
                Try again
              </Button>
            </PaleNotice>
          )}
          {!contents ? (
            !isStale && (
              <Flex justifyContent="center" p="6">
                <Loader aria-label="Opening the purse" />
                <Paragraph ml="3">Opening the purse</Paragraph>
              </Flex>
            )
          ) : isPurse ? (
            <>
              {purse}
              {!isPhone && (
                <div className="under-purse">
                  <Outlet />
                </div>
              )}
            </>
          ) : (
            <>
              {!isNarrow && tab >= 0 && (
                <nav aria-label="Your purse">
                  <Tabs className="places">
                    <ul>
                      {TABS.map(({ to, label }, index) => (
                        <Tabs.Item key={to} active={index === tab}>
                          <RouterLink
                            to={to}
                            aria-current={index === tab ? 'page' : undefined}
                          >
                            {label}
                          </RouterLink>
                        </Tabs.Item>
                      ))}
                    </ul>
                  </Tabs>
                </nav>
              )}
              <Outlet />
            </>
          )}
        </main>
      </Container>
      {isNarrow && <BottomBar isPurse={isPurse || tab < 0} />}
    </div>
  );
}
