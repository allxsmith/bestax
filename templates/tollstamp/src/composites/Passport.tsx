import type { ReactNode } from 'react';
import { DescriptionList } from '@allxsmith/bestax-bulma';
import { COMPANY, NOW, md, service, team } from '../blocks/skelderby-world';
import { askedFor, clock, missing, stampOf, stateOf } from '../data/passport';
import type { Check, Release } from '../data/store';
import { BigStamp, EmptyBox, Paper, Rosette, StampMark } from './Stamps';

/** A release's passport: what it is on the left, and a box for each check. */
export function Passport({
  checks,
  release,
  fresh,
}: {
  checks: Check[];
  release: Release;
  /** The check that was stamped just now. */
  fresh: string | null;
}) {
  const state = stateOf(checks, release);
  const { name, team: owner } = service(release.service);
  const { wanted } = release;
  const day = md(wanted) === md(NOW) ? 'Today' : md(wanted);
  return (
    <section className="passport" aria-label="Release passport">
      <div className="passport-pages">
        <div className="passport-who">
          <Paper seed={2} />
          <div className="on-paper">
            <p className="is-pale">{COMPANY.name}, release passport</p>
            <div className="passport-name">
              <div className="passport-photo">
                <Rosette id={release.id} />
              </div>
              <Facts
                className="is-large"
                list={[
                  ['Name', name],
                  ['Version', release.version],
                  ['Number', release.id],
                ]}
              />
            </div>
            <Facts
              className="is-pairs"
              list={[
                ['Team', team(owner).name],
                ['Replaces', release.replaces],
                [
                  state === 'left' ? 'Was wanted' : 'Wanted',
                  `${day}, ${clock(wanted)}`,
                ],
                [
                  'Boxes filled',
                  `${checks.length - missing(checks, release).length} of ${checks.length}`,
                ],
              ]}
            />
            <Facts
              list={[
                [
                  'Carrying',
                  release.carries.map(({ text, finding }) => (
                    <span key={text} className="is-under">
                      {text}
                      {finding && `, closes ${finding}`}
                    </span>
                  )),
                ],
              ]}
            />
            {(state === 'cleared' || state === 'left') && (
              <BigStamp left={release.left} />
            )}
          </div>
        </div>
        <div className="passport-boxes">
          <Paper seed={5} />
          <ol className="on-paper" aria-label="Checks">
            {checks.map((check, place) => {
              const stamp = stampOf(release, check.id);
              return (
                <li key={check.id}>
                  <p className="box-name is-pale">
                    <span aria-hidden="true">{place + 1}</span>
                    <span>{check.name}</span>
                  </p>
                  {stamp ? (
                    <StampMark
                      check={check}
                      stamp={stamp}
                      isFresh={fresh === check.id}
                    />
                  ) : (
                    <EmptyBox who={askedFor(release, check.id)?.who} />
                  )}
                  {/* The stamp's own name says who, for a screen reader. */}
                  <p className="box-by is-pale" aria-hidden="true">
                    {stamp?.by}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

const Facts = ({
  list,
  className = '',
}: {
  list: [string, ReactNode][];
  className?: string;
}) => (
  <DescriptionList className={`passport-facts ${className}`}>
    {list.map(([label, value]) => (
      <DescriptionList.Item key={label} label={label} value={value} />
    ))}
  </DescriptionList>
);
