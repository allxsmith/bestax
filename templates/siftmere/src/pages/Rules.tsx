import { useRef } from 'react';
import { Box, Button, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { date, md, service, words } from '../blocks/skelderby-world';
import { useFocusAfter, useTitle } from '../composites/hooks.ts';
import { SieveSwitch } from '../composites/SieveSwitch.tsx';
import { capital, isYours, sift } from '../sift.ts';
import { useSiftmere } from '../siftmere.tsx';
import { SIEVES } from '../sieves/index.ts';

/** The sieves in order, what each one saves, and who may change them. */
export function Rules() {
  useTitle('House rules');
  const { alerts, layers, putBack } = useSiftmere();
  const backRef = useRef<HTMLUListElement>(null);
  // With every sieve in, what each one alone keeps out of the bowl.
  const all = sift(alerts);
  const back = alerts.filter(alert => alert.back);
  const focusAfter = useFocusAfter(backRef, back.length);
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {words(SIEVES.length)} sieves, in this order
      </Title>
      <Paragraph className="lead is-quiet measure" mb="0">
        An alert stops at the first one it can’t pass. What’s caught is kept,
        with its reason, and looked at again each time the code changes.
      </Paragraph>
      <ol className="rules">
        {layers.map(({ sieve, isIn }, at) => {
          const more = sift(alerts, [sieve.id]).left.length - all.left.length;
          return (
            <li key={sieve.id}>
              <Box className="sheet rule">
                <span className="rule-number" aria-hidden="true">
                  {at + 1}
                </span>
                <div>
                  <Title as="h2" className="heading-3">
                    {sieve.ask}
                  </Title>
                  <p className="is-quiet">{sieve.why}</p>
                </div>
                <p>
                  <strong>{all.layers[at]!.caught.length} caught</strong>
                  <span className="under is-quiet">
                    {more
                      ? `${more} more to read without it`
                      : 'The others would catch them'}
                  </span>
                </p>
                <SieveSwitch sieve={sieve} isIn={isIn} />
              </Box>
            </li>
          );
        })}
      </ol>
      <div className="halves">
        <Box className="sheet">
          <Title as="h2" className="heading-2">
            Put back by hand
          </Title>
          <ul
            className="lines backs"
            ref={backRef}
            tabIndex={-1}
            aria-label="Put back by hand"
          >
            {back.map(alert => (
              <li key={alert.id}>
                <div>
                  <strong>
                    {alert.pkg} in {service(alert.service).name}: {alert.fault}
                  </strong>
                  <p className="is-quiet">
                    {alert.back!.team ?? 'You'}, {md(date(alert.back!.on))}.
                    {alert.back!.why && ` ${capital(alert.back!.why)}.`}
                  </p>
                </div>
                {isYours(alert) && (
                  <Button
                    className="pill-outline"
                    aria-label={`Undo ${alert.pkg} in ${service(alert.service).name}, ${alert.fault}`}
                    onClick={() => {
                      focusAfter();
                      void putBack(alert.id, false);
                    }}
                  >
                    Undo
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Box>
        <Box className="sheet">
          <Title as="h2" className="heading-2">
            Who can change these
          </Title>
          <p className="ruled">
            The switches change your own view only. Any team can put one alert
            back. Lifting a sieve for everyone takes two people, and the bowl
            shows that it’s out.
          </p>
        </Box>
      </div>
    </div>
  );
}
