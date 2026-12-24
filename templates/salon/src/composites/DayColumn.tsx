import { useId, type CSSProperties } from 'react';
import {
  Block,
  Button,
  Flex,
  Icon,
  Paragraph,
  Span,
  TimeGrid,
  Title,
} from '@allxsmith/bestax-bulma';
import { NOW, TODAY, dateAt, slotOf, span, time } from '../data/dates';
import { serviceOf, type Opening, type Person } from '../data/salon';
import { clientOf, isFree, isIn, useSalon, visitsOf } from '../data/store';
import type { Visit } from '../data/visits';
import { Face } from './Parts';
import { LOOK } from './looks';

/**
 * One person's day at the desk: a TimeGrid of one column, a slot each half
 * hour, with their visits in a list laid over the slots they take. A visit
 * being moved leaves the list, so the slots it had can be picked again.
 */
export function DayColumn({
  person,
  day,
  hours,
  at,
  onPick,
  selected,
  onSelect,
  moving,
}: {
  person: Person;
  day: string;
  hours: Opening;
  at: number | null;
  onPick: (at: number) => void;
  selected?: string;
  onSelect: (visit: Visit) => void;
  moving?: Visit;
}) {
  const id = useId();
  const salon = useSalon();
  const rows = hours.to - hours.from;
  // One cut short by new hours stays on the page for as long as it shows.
  const visits = visitsOf(salon, person.id, day).filter(
    visit =>
      visit.id !== moving?.id &&
      visit.at < hours.to &&
      visit.at + visit.slots > hours.from
  );
  const past = (NOW - hours.from) / rows;
  const count = visits.filter(visit => visit.client).length;
  return (
    <section aria-labelledby={`${id}-name`}>
      <Flex alignItems="center" gap="2" mb="3">
        <Face person={person} size="32x32" />
        <Block mb="0" overflow="hidden">
          <Title as="h2" id={`${id}-name`} textSize="6" mb="0">
            {person.name}
          </Title>
          <Span display="block" textSize="7" textColor="grey">
            {isIn(salon, person.id, day)
              ? `${count} ${count === 1 ? 'visit' : 'visits'}`
              : 'Not in'}
          </Span>
        </Block>
      </Flex>
      {/* Two boxes: the grid's own margin falls outside the inner one, so it
          is as tall as the slots, which the visits are measured by. */}
      <div>
        <div className="desk-column">
          <TimeGrid
            className="desk-slots"
            aria-label={`Open times, ${person.name}`}
            aria-describedby={visits.length ? `${id}-taken` : undefined}
            columns={1}
            hourFormat="12"
            format={{ hour: 'numeric', minute: '2-digit', hour12: true }}
            data={Array.from({ length: rows }, (_, k) =>
              dateAt(day, hours.from + k)
            )}
            value={at === null ? null : dateAt(day, at)}
            onChange={picked => picked && onPick(slotOf(picked))}
            unselectableTimes={slot =>
              !isFree(
                salon,
                person.id,
                day,
                slotOf(slot),
                moving?.slots ?? 1,
                moving?.id
              )
            }
          />
          {day === TODAY && past > 0 && past < 1 && (
            <span
              className="desk-now"
              style={{ '--desk-past': past } as CSSProperties}
            />
          )}
          <ul
            className="desk-visits"
            aria-label={`Taken, ${person.name}`}
            style={{ '--desk-rows': rows } as CSSProperties}
          >
            {visits.map(visit => {
              const from = Math.max(visit.at, hours.from) - hours.from;
              const to =
                Math.min(visit.at + visit.slots, hours.to) - hours.from;
              return (
                <li
                  key={visit.id}
                  style={{ gridRow: `${from + 1} / ${to + 1}`, gridColumn: 1 }}
                >
                  <Taken
                    visit={visit}
                    name={clientOf(salon, visit.client)?.name}
                    selected={visit.id === selected}
                    disabled={Boolean(moving)}
                    onSelect={() => onSelect(visit)}
                  />
                </li>
              );
            })}
          </ul>
          <Paragraph id={`${id}-taken`} visibility="hidden" mb="0">
            Taken times are in the list that follows.
          </Paragraph>
        </div>
      </div>
    </section>
  );
}

/** The id of what is in the day at a time, for moving the focus to it. */
export const takenId = ({ who, at }: { who: string; at: number }) =>
  `desk-${who}-${at}`;

/** A visit or a break over its slots. Its whole name is in the panel it opens. */
function Taken({
  visit,
  name,
  selected,
  disabled,
  onSelect,
}: {
  visit: Visit;
  name?: string;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const look = LOOK[visit.status];
  const what = serviceOf(visit.service)?.name ?? visit.what ?? 'Break';
  const long = visit.slots > 1;
  return (
    <Button
      id={takenId(visit)}
      className={`desk-visit${visit.status === 'break' ? ' desk-visit-break' : ''}`}
      size="small"
      bgColor={look.color}
      backgroundColorShade={look.color && 'soft'}
      isFocused={selected}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      aria-label={[
        name ?? what,
        name && what,
        span(visit.at, visit.slots),
        look.word,
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <Span display="flex" alignItems="center" gap="1">
        <Span
          textWeight="semibold"
          textAlign="left"
          overflow="hidden"
          flexGrow="1"
          style={{ textOverflow: 'ellipsis' }}
        >
          {name ?? what}
        </Span>
        <Icon name={look.icon} size="small" />
      </Span>
      <Span
        display="block"
        overflow="hidden"
        style={{ textOverflow: 'ellipsis' }}
      >
        {long
          ? span(visit.at, visit.slots)
          : name
            ? `${time(visit.at)}, ${what}`
            : time(visit.at)}
      </Span>
      {long && (
        <Span
          display="block"
          overflow="hidden"
          style={{ textOverflow: 'ellipsis' }}
        >
          {what}
        </Span>
      )}
      {long && <Span display="block">{look.word}</Span>}
    </Button>
  );
}
