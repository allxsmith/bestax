import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Block,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Span,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { formatDay, formatTime } from '../blocks/booking-form';
import { Band } from '../blocks/marketing-kit';
import { Timetable as Grid, type TimetableItem } from '../blocks/timetable';
import { ClassDialog } from '../composites/ClassDialog';
import { PageIntro } from '../composites/PageIntro';
import { SessionRow, SessionTile } from '../composites/SessionTile';
import {
  ClearFilters,
  WeekFilters,
  type Filters,
} from '../composites/WeekFilters';
import { COACHES, SLOTS, TYPES, TYPE_KEYS } from '../content';
import { countOf, useSpots } from '../spots';
import { useNow } from '../useNow';
import {
  AHEAD,
  allSessions,
  dayKey,
  isClosed,
  sessionsOf,
  weekDays,
  weekLabel,
  type Session,
} from '../week';
import type { TypeKey } from '../types';

type Slot = TimetableItem & { session: Session };

/**
 * The week's classes. The filters and the open class are in the address, so
 * another page can link to a coach's classes or to one class:
 * `?type=boxing`, `?coach=tariq`, `?day=2026-12-16`, `?class=<its id>`.
 */
export function Timetable() {
  const [params, setParams] = useSearchParams();
  const spots = useSpots();
  const now = useNow();
  const today = dayKey(now);

  const asked = params.get('type');
  const type = TYPE_KEYS.includes(asked as TypeKey) ? (asked as TypeKey) : null;
  const coach = COACHES.find(one => one.id === params.get('coach')) ?? null;
  const picked =
    allSessions(now).find(one => one.id === params.get('class')) ?? null;

  const [hideFull, setHideFull] = useState(false);
  // A day asked for, or the open class's, else today.
  const [chosen, setDay] = useState(picked?.day ?? params.get('day'));
  // Or today again, once a new week has left the chosen day behind.
  const day =
    chosen && [0, 1].some(w => weekDays(w, now).some(d => dayKey(d) === chosen))
      ? chosen
      : today;
  const week = weekDays(0, now).some(one => dayKey(one) === day) ? 0 : 1;
  const days = weekDays(week, now);

  // From the address as it is now, since two quick changes can land before
  // this page renders again.
  const change = (next: Record<string, string | null>) => {
    const all = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(next)) {
      if (value) all.set(key, value);
      else all.delete(key);
    }
    setParams(all, { replace: true, preventScrollReset: true });
  };
  // In the address too, so the page loaded again or shared keeps the day.
  const pickDay = (key: string) => {
    setDay(key);
    change({ day: key });
  };
  const clear = () => {
    setHideFull(false);
    change({ type: null, coach: null });
    // The button that was clicked goes with the empty timetable.
    document.getElementById('all-classes')?.focus();
  };
  const onFilters = (next: Partial<Filters>) => {
    if (next.hideFull !== undefined) setHideFull(next.hideFull);
    if (next.type !== undefined) change({ type: next.type });
    if (next.coach !== undefined) change({ coach: next.coach });
  };
  const open = (session: Session) => change({ class: session.id });

  const filtered = Boolean(type || coach || hideFull);
  const ofKind = sessionsOf(week, now).filter(
    session =>
      (!type || session.format.type === type) &&
      (!coach || session.coach.id === coach.id)
  );
  const items: Slot[] = ofKind
    // A class the visitor is in, or waits for, stays when full ones hide.
    .filter(
      session => !hideFull || spots[session.id] || countOf(session).left > 0
    )
    .map(session => ({
      id: session.id,
      column: session.day,
      row: session.time,
      session,
    }));
  const shown = days.find(one => dayKey(one) === day) ?? now;
  // A desktop shows the week and a phone one day of it, so the line names
  // whichever of the two has nothing.
  const wholeWeek = items.length === 0;
  const that = wholeWeek ? 'that week' : 'that day';
  const hidden = ofKind.some(session => wholeWeek || session.day === day);
  const reason =
    !wholeWeek && isClosed(shown)
      ? 'The club is closed that day.'
      : hidden
        ? `Every class ${that} is full. Show the full ones to join a waitlist.`
        : coach && type
          ? `${coach.name} has no ${TYPES[type].name.toLowerCase()} classes ${that}.`
          : filtered
            ? 'Try another day, another type of class, or any coach.'
            : 'Try another day.';

  return (
    <>
      <PageIntro
        icon="calendar-week"
        crumb="Timetable"
        title="Timetable"
        text="Book up to seven days ahead. Cancel up to two hours before and your spot goes to the next person waiting."
      />
      <Band>
        <WeekFilters
          week={week}
          weekName={weekLabel(days)}
          onWeek={next =>
            pickDay(next === 0 ? today : dayKey(weekDays(next, now)[0]))
          }
          filters={{ type, coach: coach?.id ?? null, hideFull }}
          onFilters={onFilters}
        />
        {/* Below the desktop the timetable is one day's list, and these pick the day. */}
        <Block visibilityDesktop="hidden">
          <Flex role="group" aria-label="Day" gap="0.5" mb="4">
            {days.map(one => {
              const key = dayKey(one);
              return (
                <ToggleButton
                  key={key}
                  color="primary"
                  className="yard-day"
                  pressed={key === day}
                  aria-label={formatDay(one)}
                  onPressedChange={() => pickDay(key)}
                >
                  <span>
                    <Span display="block" textSize="7">
                      {one.toLocaleDateString('en-US', { weekday: 'short' })}
                    </Span>
                    {one.getDate()}
                  </span>
                </ToggleButton>
              );
            })}
          </Flex>
          <Paragraph textWeight="semibold">{formatDay(shown)}</Paragraph>
        </Block>
        <Grid<Slot>
          label={`Classes, ${weekLabel(days)}`}
          ruled
          centered
          columns={days.map(one => ({
            id: dayKey(one),
            label: one.toLocaleDateString('en-US', { weekday: 'short' }),
            note: String(one.getDate()),
            current: dayKey(one) === today,
          }))}
          rows={SLOTS.map(slot => ({ id: slot, label: formatTime(slot) }))}
          items={items}
          phoneColumn={day}
          hideColumnInList
          listUpTo="tablet"
          renderItem={({ session }, { fold }) =>
            fold === 'list' ? (
              <SessionRow
                session={session}
                spot={spots[session.id]}
                onOpen={open}
              />
            ) : (
              <SessionTile
                session={session}
                spot={spots[session.id]}
                onOpen={open}
              />
            )
          }
          empty={
            <EmptyState
              icon={
                <Icon
                  name={filtered ? 'filter-circle-xmark' : 'calendar-xmark'}
                />
              }
              title={filtered ? 'No classes match' : 'No classes that day'}
              titleAs="h2"
              description={reason}
            >
              {filtered && (
                <EmptyState.Actions>
                  <ClearFilters onClear={clear} />
                </EmptyState.Actions>
              )}
            </EmptyState>
          }
        />
        <Paragraph mt="5">
          <Icon name="circle-info" size="small" /> Classes open {AHEAD} days
          ahead. Open gym runs alongside every class.
        </Paragraph>
      </Band>
      <ClassDialog
        session={picked}
        first={params.get('first') === '1'}
        onClose={() => change({ class: null })}
        onPick={session => {
          setDay(session.day);
          change({ class: session.id, day: session.day });
        }}
      />
    </>
  );
}
