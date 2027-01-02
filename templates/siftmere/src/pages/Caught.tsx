import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Paragraph,
  Progress,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { low, service, SEVERITIES } from '../blocks/skelderby-world';
import {
  useCurrentInView,
  useFocusAfter,
  useIsPhone,
  useTitle,
} from '../composites/hooks.ts';
import { ShowMore } from '../composites/ShowMore.tsx';
import { Said, SieveDrawing } from '../composites/Stones.tsx';
import type { Alert } from '../scanner.ts';
import { capital, isYours, worstFirst, type Sifted } from '../sift.ts';
import { useSiftmere } from '../siftmere.tsx';

const ROWS = 12;

function Row({
  alert,
  why,
  isPhone,
}: {
  alert: Alert;
  why: string;
  isPhone: boolean;
}) {
  const { putBack } = useSiftmere();
  const isBack = isYours(alert);
  const reason = isBack ? 'You put it back' : capital(why);
  const button = (
    <Button
      className="pill-outline"
      onClick={() => void putBack(alert.id, !isBack)}
      aria-label={`${isBack ? 'Undo' : 'Put back'} ${alert.pkg} ${alert.has} in ${service(alert.service).name}, ${alert.fault}`}
    >
      {isBack ? 'Undo' : 'Put back'}
    </Button>
  );
  const name = (
    <>
      <strong>{alert.pkg}</strong>
      <span className="under is-quiet">{alert.has}</span>
    </>
  );
  if (isPhone)
    return (
      <Tr>
        <Th scope="row">
          {name}
          <span className="under">{alert.fault}</span>
          <span className="under is-quiet">{reason}</span>
        </Th>
        <Td className="row-end">
          <Said said={alert.said} />
          {button}
        </Td>
      </Tr>
    );
  return (
    <Tr>
      <Th scope="row">{name}</Th>
      <Td>{alert.fault}</Td>
      <Td className="is-quiet">{reason}</Td>
      <Td>
        <Said said={alert.said} />
      </Td>
      <Td className="row-end">{button}</Td>
    </Tr>
  );
}

/** What one sieve caught, worst first, with what you put back still in its row. */
function CaughtList({
  layer,
  onPutIn,
}: {
  layer: Sifted['layers'][number];
  onPutIn: () => void;
}) {
  const isPhone = useIsPhone();
  const { setIsIn } = useSiftmere();
  const [most, setMost] = useState(ROWS);
  const { sieve, isIn, caught, yours } = layer;
  const all = worstFirst([...caught, ...yours]);
  const shown = all.slice(0, most);
  if (!all.length)
    return (
      <Box className="sheet">
        <Title as="h2" className="heading-3">
          {isIn ? 'It caught nothing' : 'This sieve is lifted out'}
        </Title>
        <Paragraph className="is-quiet" mb={isIn ? '0' : '4'}>
          {isIn
            ? 'Every alert that got this far went through.'
            : 'Nothing stops here in your view.'}
        </Paragraph>
        {!isIn && (
          <Button
            color="primary"
            onClick={() => {
              onPutIn();
              setIsIn(sieve.id, true);
            }}
          >
            Put the sieve back
          </Button>
        )}
      </Box>
    );
  return (
    <Box className="sheet sheet-table">
      <Table isFullwidth className="rows" aria-label={`Caught: ${sieve.no}`}>
        <Thead>
          <Tr>
            <Th>Package</Th>
            {!isPhone && (
              <>
                <Th>What’s wrong</Th>
                <Th>Why it’s here</Th>
              </>
            )}
            <Th className={isPhone ? 'row-end' : undefined}>Scanner said</Th>
            {!isPhone && (
              <Th>
                <span className="is-sr-only">Put back</span>
              </Th>
            )}
          </Tr>
        </Thead>
        <Tbody>
          {shown.map(alert => (
            <Row
              key={alert.id}
              alert={alert}
              why={sieve.caught(alert)}
              isPhone={isPhone}
            />
          ))}
        </Tbody>
      </Table>
      <ShowMore
        shown={shown.length}
        of={all.length}
        onMore={() => setMost(most + ROWS)}
      >
        {yours.length > 0 && `, ${low(yours.length)} put back by you`}
      </ShowMore>
    </Box>
  );
}

/** Everything the sieves took out, and why, so that anyone can put one back. */
export function Caught() {
  useTitle('What they caught');
  const [params] = useSearchParams();
  const { alerts, left, layers } = useSiftmere();
  const at = Math.max(
    0,
    layers.findIndex(({ sieve }) => sieve.id === params.get('sieve'))
  );
  const layer = layers[at]!;
  const { sieve, isIn, caught } = layer;
  const listRef = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter(listRef, isIn);
  const pillsRef = useCurrentInView(sieve.id);
  const counts = SEVERITIES.map(
    said => caught.filter(alert => alert.said === said).length
  );
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {alerts.length - left.length} caught, and why
      </Title>
      <nav ref={pillsRef} className="pills" aria-label="The sieves">
        {layers.map(one => (
          <Link
            key={one.sieve.id}
            to={`/caught?sieve=${one.sieve.id}`}
            replace
            preventScrollReset
            aria-current={one === layer ? 'page' : undefined}
          >
            {one.sieve.no}{' '}
            <span className="pill-count">
              {one.isIn ? one.caught.length : 'lifted out'}
            </span>
          </Link>
        ))}
      </nav>
      <div className="split is-aside-first">
        <div
          ref={listRef}
          tabIndex={-1}
          role="group"
          aria-label="What it caught"
        >
          <CaughtList key={sieve.id} layer={layer} onPutIn={focusAfter} />
        </div>
        <aside className="pile">
          <Box className="sheet">
            <div className="sheet-drawing">
              <SieveDrawing
                caught={caught}
                through={layer.through}
                at={at}
                isIn={isIn}
              />
            </div>
            <Title as="h2" className="heading-2">
              {sieve.ask}
            </Title>
            <p className="is-quiet">{sieve.why}</p>
            <dl className="lines counts">
              {SEVERITIES.map((said, one) => (
                <div key={said}>
                  <dt>
                    <Said said={said} />
                  </dt>
                  <dd>
                    <Progress
                      aria-hidden="true"
                      value={counts[one]}
                      max={Math.max(1, ...counts) * 1.1}
                      mb="0"
                    />
                    <strong>{counts[one]}</strong>
                  </dd>
                </div>
              ))}
            </dl>
          </Box>
          <Box className="sheet">
            <Title as="h3" className="heading-3">
              What it can’t know
            </Title>
            <p className="is-quiet">{sieve.blind}</p>
          </Box>
        </aside>
      </div>
    </div>
  );
}
