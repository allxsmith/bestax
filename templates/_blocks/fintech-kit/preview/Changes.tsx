import { startTransition, useEffect, useState } from 'react';
import {
  Link,
  Outlet,
  useLoaderData,
  useNavigate,
  useOutletContext,
  useRevalidator,
  type RouteObject,
} from 'react-router';
import {
  Button,
  Buttons,
  Paragraph,
  Section,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { useChange } from './blocks/fintech-kit';

// `useChange` on its own, for the browser test: a count that changes, under a
// list that is slow to draw, so words that didn't wait for it would come first.
// The router draws without transitions here, as the money demos have it.

const store = { count: 0, broken: false, wait: 30 };
const pause = (ms: number) => new Promise(done => setTimeout(done, ms));

const loader = async () => {
  // How the next load goes is said ahead of it, and is for that load only.
  const { count, broken, wait } = store;
  Object.assign(store, { broken: false, wait: 30 });
  await (wait === Infinity ? new Promise(() => {}) : pause(wait));
  if (broken) throw new Error('The count did not load.');
  return { count };
};

/** Slow on purpose: a few milliseconds of sums for each row. */
function Row({ count }: { count: number }) {
  let sum = 0;
  for (let k = 0; k < 1_000_000; k++) sum += Math.sqrt(k + count);
  return <li data-sum={sum.toFixed(0)}>{count}</li>;
}

/** Outlives the page, so it hears of a change whose page has gone. */
function Frame() {
  const [ended, setEnded] = useState(0);
  // Something else on the page that draws in a transition of its own.
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => startTransition(() => setBeat(was => was + 1)),
      50
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <Section>
      <Paragraph id="ended">{ended} ended</Paragraph>
      <Paragraph id="beat">{beat}</Paragraph>
      <Link to="/changes/away">Elsewhere</Link>
      <Outlet context={() => setEnded(was => was + 1)} />
    </Section>
  );
}

function Count() {
  const { count } = useLoaderData<typeof loader>();
  const end = useOutletContext<() => void>();
  const { busy, error, run } = useChange();
  const { revalidate } = useRevalidator();
  const navigate = useNavigate();
  const [said, setSaid] = useState('');
  const [ticking, setTicking] = useState(false);
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => void revalidate(), 45);
    return () => clearInterval(timer);
  }, [ticking, revalidate]);
  const change = async (make: () => unknown) => {
    let made = 0;
    const went = await run(async () => {
      await make();
      made = store.count;
    });
    end();
    if (went) setSaid(`The count is ${made}.`);
  };
  const add = () => change(() => store.count++);
  return (
    <>
      <Title>Changes</Title>
      <Buttons>
        <Button id="add" isLoading={busy} onClick={() => void add()}>
          Add one
        </Button>
        <Button onClick={() => void change(() => {})}>Save as it is</Button>
        <Button
          onClick={() => {
            void add();
            setTimeout(() => void add(), 45);
          }}
        >
          Add two
        </Button>
        <Button
          onClick={() =>
            void change(() => Promise.reject(new Error('Refused.')))
          }
        >
          Be refused
        </Button>
        <Button onClick={() => void change(() => (store.broken = true))}>
          Fail to load
        </Button>
        <Button onClick={() => void change(() => (store.wait = 5000))}>
          Load slowly
        </Button>
        <Button onClick={() => void change(() => (store.wait = Infinity))}>
          Never load
        </Button>
        <Button
          onClick={() => {
            void add();
            setTimeout(() => void navigate('/changes/away'), 10);
          }}
        >
          Add one and leave
        </Button>
      </Buttons>
      <Switch
        checked={ticking}
        onChange={event => setTicking(event.target.checked)}
      >
        Reload on a timer
      </Switch>
      <Paragraph role="status">{said}</Paragraph>
      {error && <Paragraph role="alert">{error}</Paragraph>}
      <ol id="rows">
        {Array.from({ length: 30 }, (_, k) => (
          <Row key={k} count={count} />
        ))}
      </ol>
    </>
  );
}

export const changes: RouteObject = {
  path: '/changes',
  Component: Frame,
  children: [
    {
      index: true,
      loader,
      Component: Count,
      ErrorBoundary: () => <Title>It did not load</Title>,
    },
    {
      path: 'away',
      Component: () => <Link to="/changes">Back to the count</Link>,
    },
  ],
};
