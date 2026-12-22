import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Loader,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { ErrorPage } from '../blocks/error-page';
import { ErrorNav } from '../composites/ErrorNav';
import { LinkRows } from '../composites/LinkRows';
import { Probe } from '../composites/Probe';

const WAIT = 12;
const SAVED = [
  {
    icon: 'list',
    title: 'Delivery log: orders-prod',
    text: 'Saved 4 minutes ago',
  },
  { icon: 'book', title: 'Docs: retries and backoff', text: 'Saved yesterday' },
  { icon: 'code', title: 'Event: order.created', text: 'Saved 2 days ago' },
];

export function Offline() {
  const [left, setLeft] = useState(WAIT);
  const [opened, setOpened] = useState('');
  // The demo counts down, tries, and starts over: it never finds a network.
  useEffect(() => {
    const timer = setTimeout(
      () => setLeft(now => (now > 0 ? now - 1 : WAIT)),
      left > 0 ? 1000 : 1500
    );
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <ErrorPage
      header={<ErrorNav />}
      scene={<Probe palette="aurora" seed={40} />}
      code="No connection"
      icon="wifi"
      title="You’re offline"
      text="Driftwire can’t reach the internet. We’ll pick up where you left off as soon as you’re back."
      actions={
        <Button
          color="primary"
          size="medium"
          isLoading={left === 0}
          onClick={() => setLeft(0)}
        >
          <Icon name="rotate-right" />
          <span>Try now</span>
        </Button>
      }
      foot="On a work network? A firewall may be blocking driftwire.example."
    >
      <Box bgColor="scheme-main-bis" shadow="shadowless" py="3">
        <Flex alignItems="center" gap="1.5">
          <Loader aria-hidden />
          {/* One announcement a try, not one a second. */}
          <span aria-hidden>
            {left > 0 ? (
              <>
                Trying again in <Strong>{left}</Strong>{' '}
                {left === 1 ? 'second' : 'seconds'}
              </>
            ) : (
              'Trying now'
            )}
          </span>
          <span className="is-sr-only" role="status">
            {left === 0
              ? 'Trying now'
              : left === WAIT
                ? `Still offline. Trying again in ${WAIT} seconds.`
                : ''}
          </span>
        </Flex>
      </Box>
      <Title as="h2" textSize="6" textWeight="semibold" mb="2">
        Saved on this device
      </Title>
      <LinkRows
        label="Saved on this device"
        rows={SAVED.map(page => ({
          ...page,
          end: (
            <Button
              size="small"
              aria-label={`Open ${page.title}`}
              onClick={() => setOpened(page.title)}
            >
              Open
            </Button>
          ),
        }))}
      />
      <Paragraph role="status" textSize="7">
        {opened && `A real app would open its saved copy of “${opened}” here.`}
      </Paragraph>
    </ErrorPage>
  );
}
