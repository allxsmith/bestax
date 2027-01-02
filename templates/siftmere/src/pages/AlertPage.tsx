import { Fragment } from 'react';
import { Link, useParams } from 'react-router';
import { Box, Button, Icon, Title } from '@allxsmith/bestax-bulma';
import {
  date,
  due,
  finding,
  md,
  service,
  team,
  teamOf,
  type Finding,
} from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import type { Alert } from '../scanner.ts';
import { capital, stopOf } from '../sift.ts';
import { useSiftmere } from '../siftmere.tsx';
import { SIEVES } from '../sieves/index.ts';
import { NotFound } from './NotFound.tsx';

/** What's left to do once the package is moved, from the finding's own fix. */
function restOf(fix: string, move: string) {
  if (!fix.startsWith(move)) return fix;
  const rest = fix.slice(move.length).replace(/^ and /, '');
  return rest === '.' ? 'Nothing else has to change.' : capital(rest);
}

function Opened({ alert, found }: { alert: Alert; found: Finding }) {
  useTitle(found.title);
  const { alerts, sent, send } = useSiftmere();
  const isSent = sent.includes(found.id);
  const holder = service(found.service);
  const move = `Move ${alert.pkg} to ${alert.fixed}`;
  const stop = stopOf(alert);
  const chain = [
    { name: holder.name, role: 'the service' },
    ...(alert.via ? [{ name: alert.via.name, role: 'what it asked for' }] : []),
    { name: alert.pkg, role: `${alert.has}, the one that’s wrong` },
  ];
  return (
    <div className="wrap page is-alert">
      <Link to="/" className="go is-back">
        <Icon name="arrow-left" size="small" />
        The sieves
      </Link>
      <div className="split">
        <div className="pile">
          <header>
            <p className="facts">
              <strong>{found.id}</strong>
              <span>{found.severity}</span>
              <span>Found {md(date(found.found))}</span>
              <span>Due {md(due(found))}</span>
            </p>
            <Title as="h1" className="heading-1">
              {found.title}
            </Title>
          </header>
          <Box className="sheet">
            <Title as="h2" className="heading-2">
              How it got in
            </Title>
            <ol className="chain">
              {chain.map(({ name, role }, at) => (
                <Fragment key={name}>
                  {at > 0 && (
                    <li className="chain-arrow" aria-hidden="true">
                      <Icon name="arrow-right" />
                    </li>
                  )}
                  <li
                    className={at === chain.length - 1 ? 'is-few' : undefined}
                  >
                    <strong>{name}</strong>
                    <span>{role}</span>
                  </li>
                </Fragment>
              ))}
            </ol>
          </Box>
          <Box className="sheet">
            <Title as="h2" className="heading-2">
              {stop
                ? `A sieve caught it${alert.back ? ', and it was put back' : ''}`
                : 'It went through every sieve'}
            </Title>
            <dl className="lines answers">
              {SIEVES.map(sieve => (
                <div key={sieve.id}>
                  <dt>{sieve.ask}</dt>
                  <dd>
                    {sieve.passes(alert)
                      ? sieve.yes(alert, alerts)
                      : `No, ${sieve.caught(alert)}.${
                          sieve === stop && alert.back?.why
                            ? ` But ${alert.back.why}, so ${alert.back.team ?? 'you'} put it back.`
                            : ''
                        }`}
                  </dd>
                </div>
              ))}
            </dl>
          </Box>
        </div>
        <div className="pile is-beside">
          <Box className="sheet is-lake">
            <Title as="h2" className="heading-2">
              {move}
            </Title>
            <p className="lead">{restOf(found.fix, move)}</p>
            <dl className="lines pairs">
              <div>
                <dt>Comes with</dt>
                <dd>
                  {alert.via
                    ? `${alert.via.name} ${alert.via.next}`
                    : 'On its own'}
                </dd>
              </div>
              <div>
                <dt>About</dt>
                <dd>{found.hours} hours</dd>
              </div>
              <div>
                <dt>Team</dt>
                <dd>{team(teamOf(found)).name}</dd>
              </div>
            </dl>
            <Button
              className="on-lake is-wide"
              onClick={() => void send(found.id, !isSent)}
            >
              {isSent ? 'Take it back from Darnwick' : 'Send it to Darnwick'}
            </Button>
            <p role="status" className="sent">
              {isSent &&
                `${team(teamOf(found)).name} will see it in their plan, due ${md(due(found))}.`}
            </p>
          </Box>
          <Box className="sheet about">
            <Title as="h2" className="heading-2">
              What’s wrong
            </Title>
            <p>{found.wrong}</p>
            <Title as="h3" className="heading-3">
              What it touches
            </Title>
            <p>{found.touches}.</p>
            <Title as="h3" className="heading-3">
              Done when
            </Title>
            <p>{found.done}</p>
          </Box>
        </div>
      </div>
    </div>
  );
}

/** One finding: how it got in, why no sieve stopped it, and what fixes it. */
export function AlertPage() {
  const { id } = useParams();
  const { alerts } = useSiftmere();
  const alert = alerts.find(one => one.finding === id);
  return alert ? (
    <Opened key={id} alert={alert} found={finding(alert.finding!)} />
  ) : (
    <NotFound />
  );
}
