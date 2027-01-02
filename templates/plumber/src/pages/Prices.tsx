import { useId, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Button,
  CheckboxCard,
  Checkboxes,
  Column,
  Columns,
  Container,
  Icon,
  Link,
  Paragraph,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { Lines } from '../composites/Lines.tsx';
import { Wheel } from '../composites/marks.tsx';
import { Panel } from '../composites/Panel.tsx';
import { Pipe } from '../composites/Pipe.tsx';
import { Reviews } from '../composites/Reviews.tsx';
import { between, dollars, onDay } from '../format.ts';
import { usePicks } from '../picks.tsx';
import { AN_HOUR, billFor, COMING_OUT, JOBS, priceOf } from '../prices.ts';
import { firstName, PHONE, plumberOf, REVIEWS, TOWNS } from '../site.ts';
import { useLoaded } from '../useLoaded.ts';
import { visits } from '../visits/index.ts';

/** Who could come first, and the way to book it. */
function Soonest({ total }: { total: number }) {
  const { value: slots, hasFailed } = useLoaded(visits.times);
  const first = slots?.[0];
  const plumber = first && plumberOf(first.plumber);
  return (
    <div className="soonest">
      <div>
        <Paragraph className="soonest-when">
          {first && plumber
            ? `${firstName(plumber)} could be there ${onDay(first.start)}, ${between(first)}`
            : slots
              ? `We’re full just now. Call ${PHONE}`
              : hasFailed
                ? `We can’t see our diary. Call ${PHONE}`
                : 'Looking for our next free time'}
        </Paragraph>
        <Paragraph>
          If it’ll cost more than {dollars(total)}, {plumber?.they ?? 'we'}’ll
          ask you first.
        </Paragraph>
      </div>
      <Button as={RouterLink} to="/book" className="is-copper">
        <span>Book a visit</span>
        <Icon name="arrow-right" size="small" />
      </Button>
    </div>
  );
}

const textOf = ({ text }: { text: string }) => text;

/** What's wrong, and what it costs to put right. */
export function Prices() {
  const { picks, setPicks, bill } = usePicks();
  const id = useId();
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);
  const pick = (ids: string[]) => {
    setPicks(ids);
    setSaid([
      { id: ids.join(), text: `In all, ${dollars(billFor(ids).total)}` },
    ]);
  };
  return (
    <>
      <div className="is-tiled first">
        <Container>
          <Title as="h1" id={id} tabIndex={-1}>
            What’s wrong? <span>Here’s what it costs.</span>
          </Title>
          <Paragraph className="lead">
            Pick as many as you like. Each one adds a length of pipe, and a
            longer pipe costs more.
          </Paragraph>
          <div className="wrong">
            <div>
              <Checkboxes
                name="wrong"
                aria-labelledby={id}
                className="jobs"
                value={picks}
                onChange={pick}
              >
                {JOBS.map(job => (
                  <CheckboxCard
                    key={job.id}
                    value={job.id}
                    title={job.name}
                    description={dollars(priceOf(job))}
                  />
                ))}
              </Checkboxes>
              <Paragraph className="rates">
                Coming out is {dollars(COMING_OUT)}, once. Then it’s{' '}
                {dollars(AN_HOUR)} an hour, and parts at what we pay for them.
              </Paragraph>
            </div>
            <div>
              <Pipe {...bill} />
              <StatusRegion items={said} describe={textOf} />
              <Soonest total={bill.total} />
            </div>
          </div>
        </Container>
      </div>
      <Container className="under">
        <Columns isDesktop>
          <Column sizeDesktop="two-fifths">
            <Link as={RouterLink} to="/water-everywhere" className="leak-card">
              <Wheel />
              <span>
                <strong>Water everywhere?</strong>
                <span>Turn this first. Then call us.</span>
              </span>
              <Icon name="arrow-right" />
            </Link>
            <Panel title="Where we go">
              <Lines
                className="is-names"
                rows={TOWNS.map(({ name, when }) => ({
                  id: name,
                  label: name,
                  value: when,
                }))}
              />
            </Panel>
          </Column>
          <Column>
            <Panel title="What we said, and what they paid">
              {/* The two where the prices differ say the most. */}
              <Reviews
                reviews={REVIEWS.filter(({ said, paid }) => said !== paid)}
              />
              <Link as={RouterLink} to="/said" className="more">
                All of them
              </Link>
            </Panel>
          </Column>
        </Columns>
      </Container>
    </>
  );
}
