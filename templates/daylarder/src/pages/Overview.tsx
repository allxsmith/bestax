import { useEffect, useRef } from 'react';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Paragraph,
  SegmentedControl,
  Select,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { CircuitTable } from '../composites/CircuitTable';
import { HalfHour } from '../composites/HalfHour';
import { sayIt, usePicked, useSaid, useTitle } from '../composites/hooks';
import { Ledger } from '../composites/Ledger';
import { Panel } from '../composites/Panel';
import { DayBars, RangeBars } from '../composites/PowerBars';
import { Stepper } from '../composites/Stepper';
import { Tonight } from '../composites/Tonight';
import { WhatItCost } from '../composites/WhatItCost';
import { WhereItWent } from '../composites/WhereItWent';
import {
  GROUPS,
  HALF_HOURS,
  NOW,
  PAST_DAYS,
  WHOLE,
  clock,
  dayFromAddress,
  dayToAddress,
  longDay,
  shortDay,
} from '../data/building';
import { lastDayWithPower, tally, usualOver } from '../data/figures';
import { measured } from '../data/meter';
import { dollars, tenths, whole } from '../data/write';

/** The half hour a day opens on: the bake's end, where the battery runs out. */
const FIRST_HALF = 12;

const DAYS = Array.from({ length: PAST_DAYS + 1 }, (_, index) => {
  const day = index - PAST_DAYS;
  return { value: day, label: day === 0 ? 'Today' : shortDay(day) };
});

const HALVES = Array.from({ length: HALF_HOURS }, (_, half) => half);

export function Overview() {
  useTitle('Overview');
  const [params, pick] = usePicked();
  const dayRef = useRef<HTMLSelectElement>(null);
  const range = params.get('range');
  const days = range === 'week' ? 7 : range === 'month' ? 28 : 1;
  const isDay = days === 1;
  const day = dayFromAddress(params.get('day')) ?? 0;
  const group = GROUPS.find(({ id }) => id === params.get('circuits')) ?? WHOLE;
  const asked =
    HALVES.find(half => clock(half) === params.get('at')) ?? FIRST_HALF;
  const half = day === 0 ? Math.min(asked, NOW - 1) : asked;

  const slots = isDay ? measured(day) : measured(1 - days, 0);
  const total = tally(slots, group.circuits);
  const isWhole = group === WHOLE;
  const hasPower = total.use > 0;
  const usual = isDay ? usualOver(slots, group.circuits) : null;
  const made = total.sun + total.stored + total.sold;

  const openDay = (next: number) =>
    pick({ range: null, day: next === 0 ? null : dayToAddress(next) });

  // What opened the day can go with what it was in, a range or an empty state,
  // so the keyboard moves on to the day it picked.
  const toDayRef = useRef(false);
  const openDayAndFocus = (next: number) => {
    toDayRef.current = true;
    openDay(next);
  };
  useEffect(() => {
    if (!toDayRef.current || !dayRef.current) return;
    toDayRef.current = false;
    focusIfLost(dayRef.current);
  });

  const title = !isDay
    ? `The last ${days} days`
    : day === 0
      ? 'Today, half hour by half hour'
      : longDay(day);
  const said = useSaid(
    `${group.name}, ${isDay ? (day === 0 ? 'today' : longDay(day)) : `the last ${days} days`}: ${tenths(total.use)} kWh used.`
  );
  // On a day with nothing measured, today's plan may still have a bar to draw.
  const lastDay = hasPower ? null : lastDayWithPower(day, group.circuits);

  return (
    <>
      <Tonight />
      <Container className="page-width page-body">
        <div className="controls">
          <SegmentedControl
            aria-label="Range"
            color="primary"
            value={isDay ? 'day' : days === 7 ? 'week' : 'month'}
            onChange={value => pick({ range: value === 'day' ? null : value })}
          >
            <SegmentedControl.Segment value="day">Day</SegmentedControl.Segment>
            <SegmentedControl.Segment value="week">
              7 days
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="month">
              28 days
            </SegmentedControl.Segment>
          </SegmentedControl>
          {isDay ? (
            <Stepper
              label="Day"
              before="The day before"
              after="The day after"
              steps={DAYS}
              value={day}
              onChange={openDay}
              listRef={dayRef}
            />
          ) : null}
          <Select
            aria-label="Circuits"
            value={group.id}
            onChange={event =>
              pick({
                circuits:
                  event.target.value === WHOLE.id ? null : event.target.value,
              })
            }
          >
            {GROUPS.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          <Paragraph className="is-quiet controls-note" textSize="7">
            {!isDay
              ? `${shortDay(1 - days)} to today, 16:30`
              : day === 0
                ? 'Midnight to 16:30, with the rest of the day as planned'
                : 'Midnight to midnight'}
          </Paragraph>
        </div>

        <Panel
          title={title}
          lead={
            isWhole
              ? `Above the line is what the building used and where it came from, below it what the roof made to spare, in kWh ${isDay ? 'each half hour' : 'a day'}.`
              : `What the ${group.name.toLowerCase()} used and where it came from, in kWh ${isDay ? 'each half hour' : 'a day'}. Spare power belongs to the whole building, so it isn’t split here.`
          }
        >
          {isDay && day < 0 && !hasPower ? (
            <EmptyState
              titleAs="h3"
              icon={<Icon name="moon" size="large" />}
              title={`Nothing drew power here on ${longDay(day)}`}
              description={
                lastDay === null
                  ? 'No day before it has any either. Pick another group of circuits.'
                  : `The last day with some was ${longDay(lastDay)}.`
              }
            >
              {lastDay === null ? null : (
                <Button onClick={() => openDayAndFocus(lastDay)}>
                  Open {shortDay(lastDay)}
                </Button>
              )}
            </EmptyState>
          ) : (
            <>
              <div
                className={hasPower ? 'sheet-split has-ledger' : 'sheet-split'}
              >
                {isDay ? (
                  <DayBars
                    day={day}
                    group={group}
                    picked={hasPower ? half : null}
                    onPick={next => pick({ at: clock(next) })}
                  />
                ) : (
                  <RangeBars days={days} group={group} onOpen={openDay} />
                )}
                {hasPower ? (
                  <Ledger tally={total} usual={usual} hasSpare={isWhole} />
                ) : (
                  <Paragraph className="is-quiet">
                    Nothing drawn yet today. The paler bars are what’s planned.
                  </Paragraph>
                )}
              </div>
              {!isDay ? (
                <div className="sheet-rest controls">
                  <Paragraph className="is-quiet">
                    Press a day’s bar to open it half hour by half hour, or pick
                    it here.
                  </Paragraph>
                  <Select
                    aria-label="Open a day"
                    value=""
                    onChange={event =>
                      openDayAndFocus(Number(event.target.value))
                    }
                  >
                    <option value="" disabled>
                      Open a day
                    </option>
                    {DAYS.slice(-days).map(step => (
                      <option key={step.value} value={step.value}>
                        {step.label}
                      </option>
                    ))}
                  </Select>
                </div>
              ) : hasPower ? (
                <HalfHour
                  day={day}
                  half={half}
                  group={group}
                  onPick={next => pick({ at: clock(next) })}
                />
              ) : null}
            </>
          )}
        </Panel>

        {hasPower ? (
          <>
            <div className="sheet-pair is-two-thirds-first">
              <Panel
                title="Where it went"
                lead={`${isWhole ? `The roof made ${whole(made)} kWh${isDay && day === 0 ? ' by 16:30' : ''}. ` : ''}Each band is as wide as the power that ran along it.`}
              >
                <WhereItWent tally={total} hasSpare={isWhole} />
              </Panel>
              <Panel
                title="What it cost"
                lead={`${tenths(total.use)} kWh bought at the grid’s price would have been ${dollars(total.full)}.`}
              >
                <WhatItCost tally={total} isWhole={isWhole} />
              </Panel>
            </div>
            <Panel
              title="By circuit"
              lead="Open one to see its last two weeks."
            >
              <CircuitTable tally={total} day={isDay ? day : 0} />
            </Panel>
          </>
        ) : null}
      </Container>
      <StatusRegion items={said} describe={sayIt} />
    </>
  );
}
