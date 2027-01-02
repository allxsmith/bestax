import { useRef } from 'react';
import { Link } from 'react-router';
import { Box, Button, Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import {
  due,
  finding,
  low,
  md,
  NOW,
  s,
  service,
  SERVICES,
  SEVERITIES,
  wd,
  words,
} from '../blocks/skelderby-world';
import { useFocusAfter, useTitle } from '../composites/hooks.ts';
import { Move } from '../composites/Move.tsx';
import { SieveSwitch } from '../composites/SieveSwitch.tsx';
import {
  Bowl,
  Heap,
  Pebble,
  Said,
  SieveDrawing,
} from '../composites/Stones.tsx';
import type { Alert } from '../scanner.ts';
import { capital, isYours, listed, sift, stopOf, worstFirst } from '../sift.ts';
import { useSiftmere } from '../siftmere.tsx';
import { SIEVES } from '../sieves/index.ts';

const ORDINALS = ['first', 'second', 'third', 'fourth'];

/** A caught alert to tell of beside each sieve: its worst, and no package twice. */
function loudest(layers: ReturnType<typeof sift>['layers']) {
  const told = new Set<string>();
  return layers.map(({ caught }) => {
    const worst = worstFirst(caught);
    const one = worst.find(({ pkg }) => !told.has(pkg)) ?? worst[0];
    if (one) told.add(one.pkg);
    return one;
  });
}

/** One that needs a fix: what it is, where, and by when. */
function Fix({ alert }: { alert: Alert }) {
  const found = finding(alert.finding!);
  return (
    <li>
      <Box className="sheet fix">
        <div className="fix-what">
          <p>
            <Link to={`/alerts/${found.id}`} className="fix-name">
              {alert.pkg}
            </Link>{' '}
            <Move from={alert.has} to={alert.fixed} />
          </p>
          <p>{found.title}</p>
          <p className="is-quiet">
            {service(found.service).name},{' '}
            <span className="is-whole">
              {alert.via ? `through ${alert.via.name}` : 'used directly'}
            </span>
          </p>
        </div>
        <div className="fix-when">
          <strong>{found.id}</strong>
          <span>{found.severity}</span>
          <span className="is-quiet">due {md(due(found))}</span>
        </div>
      </Box>
    </li>
  );
}

/** Who put what back by hand, beside the bowl. */
function ByHand({ alerts }: { alerts: Alert[] }) {
  const theirs = alerts.filter(({ back }) => back?.team);
  const yours = alerts.filter(isYours);
  const count = theirs.length + yours.length;
  if (!count) return null;
  return (
    <div className="tower-side">
      <Title as="h3" className="heading-3">
        {words(count)} {s(count, 'was', 'were')} put back by hand
      </Title>
      {theirs.map(alert => {
        const stop = stopOf(alert);
        return (
          <p key={alert.id}>
            {stop &&
              `The ${ORDINALS[SIEVES.indexOf(stop)] ?? 'last'} sieve caught ${alert.pkg}, since ${stop.caught(alert)}. But `}
            {alert.back!.why
              ? `${alert.back!.why}, so ${alert.back!.team} put it back.`
              : `${alert.back!.team} put it back.`}
          </p>
        );
      })}
      {yours.length > 0 && (
        <p>
          You put back{' '}
          {yours.length > 3
            ? low(yours.length)
            : listed(
                yours.map(one => `${one.pkg} in ${service(one.service).name}`)
              )}
          .
        </p>
      )}
    </div>
  );
}

/** Every alert falling through the sieves, and what's left in the bowl. */
export function Sieves() {
  useTitle('The sieves');
  const { alerts, layers, left, lifted, putSievesBack } = useSiftmere();
  const few = left
    .filter(alert => alert.finding)
    .sort(
      (one, two) =>
        due(finding(one.finding!)).getTime() -
        due(finding(two.finding!)).getTime()
    );
  const yours = left.filter(isYours).length;
  // What only got through a gap: a sieve you lifted out would have stopped it.
  const gaps = left.filter(alert => !alert.back).map(alert => stopOf(alert));
  const noise = gaps.filter(Boolean).length;
  const out = layers.filter(({ isIn }) => !isIn);
  const told = loudest(layers);
  const need = `${words(few.length)} ${s(few.length, 'needs', 'need')} a fix`;
  let summary = `${words(SIEVES.length)} sieves took out the other ${alerts.length - left.length}.`;
  let inTheBowl = yours
    ? `${need}. The rest are there because you said so.`
    : 'In the app, counted once, in use, and reachable. These are worth a person’s time.';
  if (out.length) {
    summary = noise
      ? `${noise} more get past the ${s(out.length, 'gap')}.`
      : 'Nothing more gets past the gap. The other sieves catch it all.';
    inTheBowl = noise
      ? `${need}. The other ${noise} are noise: ${listed(SIEVES.filter(sieve => gaps.includes(sieve)).map(sieve => sieve.noise))}.`
      : `${need}. The sieves that are left catch the rest.`;
  }
  const bowlRef = useRef<HTMLParagraphElement>(null);
  const focusAfter = useFocusAfter(bowlRef, lifted.length);
  const youPut = yours ? `You put back ${low(yours)}.` : '';
  return (
    <>
      <div className="tower wrap">
        <div className="tower-head">
          <Paragraph className="is-quiet" mb="0">
            {wd(NOW)}, {md(NOW)}. Packages in {SERVICES.length} services.
          </Paragraph>
          <Title as="h1" className="heading-1">
            {alerts.length} alerts.
            <br />
            {left.length === few.length
              ? `${need}.`
              : `${left.length} to read.`}
          </Title>
          <Paragraph className="lead is-quiet" mb="0">
            {summary} {youPut}
          </Paragraph>
        </div>
        <div className="tower-heap">
          <Heap alerts={alerts} />
        </div>
        <div className="tower-key">
          <strong>What the scanner said</strong>
          <ul>
            {SEVERITIES.map(said => (
              <li key={said}>
                <Said said={said} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="tower-note wrap is-quiet">
        Lifting a sieve out changes your view only.
      </p>

      {layers.map(({ sieve, isIn, caught, through }, at) => {
        const one = told[at];
        return (
          <section key={sieve.id} className="tower wrap" aria-label={sieve.ask}>
            <div className="tower-ask">
              <div>
                <Title as="h2" className="heading-3">
                  {sieve.ask}
                </Title>
                <p className="is-quiet">
                  {isIn ? (
                    <>
                      <strong>{caught.length} no</strong>. {sieve.no}.
                    </>
                  ) : (
                    <>
                      <strong>Lifted out</strong>. Nothing stops here.
                    </>
                  )}
                </p>
              </div>
              <SieveSwitch sieve={sieve} isIn={isIn} />
            </div>
            <div className="tower-drawing">
              <SieveDrawing
                caught={caught}
                through={through}
                at={at}
                isIn={isIn}
              />
            </div>
            <div className="tower-told">
              {one ? (
                <>
                  <p className="said">
                    <Pebble said={one.said} />
                    <strong>{one.pkg}</strong>
                  </p>
                  <p className="is-quiet">
                    The scanner said {one.said.toLowerCase()}.{' '}
                    {capital(sieve.caught(one))}.
                  </p>
                  <Link to={`/caught?sieve=${sieve.id}`} className="go">
                    See all {caught.length}
                    <Icon name="arrow-right" size="small" />
                  </Link>
                </>
              ) : (
                !isIn && (
                  <p className="is-quiet">
                    Put it back and{' '}
                    {
                      sift(
                        alerts,
                        lifted.filter(id => id !== sieve.id)
                      ).layers[at]!.caught.length
                    }{' '}
                    stop here.
                  </p>
                )
              )}
            </div>
          </section>
        );
      })}

      <section className="lake" aria-label="The bowl">
        <svg
          className="lake-shore"
          viewBox="0 0 1440 26"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 26V14C180 2 300 2 480 12S800 24 960 12 1260 0 1440 12V26Z"
            fill="var(--siftmere-lake)"
          />
        </svg>
        <div className="tower wrap">
          <div className="tower-left">
            <Title as="h2" className="heading-2">
              {left.length} left
            </Title>
            <p ref={bowlRef} tabIndex={-1}>
              {inTheBowl}
            </p>
            {out.length > 0 && (
              <Button
                className="on-lake"
                onClick={() => {
                  focusAfter();
                  putSievesBack();
                }}
              >
                <Icon name="rotate-left" size="small" />
                <span>Put the {s(out.length, 'sieve')} back</span>
              </Button>
            )}
          </div>
          <div className="tower-bowl">
            <Bowl left={left} />
          </div>
          <ByHand alerts={alerts} />
        </div>
      </section>

      <section className="wrap fixes">
        <Title as="h2" className="heading-2">
          The {low(few.length)}, and what fixes them
        </Title>
        <ul className="fix-list">
          {few.map(alert => (
            <Fix key={alert.id} alert={alert} />
          ))}
        </ul>
        <Paragraph className="is-quiet measure" mb="0">
          Darnwick, the planner next door, holds these same {low(few.length)}{' '}
          with their hours. A sieve is a rule, and rules can be wrong:
          everything caught is kept, and anyone can put one back.
        </Paragraph>
      </section>
    </>
  );
}
