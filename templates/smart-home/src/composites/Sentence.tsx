/** A routine said the way you'd say it to a babysitter, each choice a yellow word. */
import { useState } from 'react';
import {
  Button,
  Dropdown,
  Icon,
  Popover,
  Select,
  TimeInput,
} from '@allxsmith/bestax-bulma';
import { DAYS, UNLESS, WHENS, WHO, type Routine } from '../data/routines';
import { clockOf, hoursIn } from '../home';

function Word<T extends string>({
  icon,
  value,
  options,
  what,
  onPick,
}: {
  icon?: string;
  value: T;
  options: Record<T, string>;
  /** What's being chosen, for a screen reader: "Who’s home". */
  what: string;
  onPick: (value: T) => void;
}) {
  return (
    <Dropdown
      className="word"
      label={
        <>
          {icon && <Icon name={icon} size="small" />}
          <span className="is-sr-only">{what}: </span>
          {options[value]}
        </>
      }
    >
      {(Object.entries(options) as [T, string][]).map(([key, label]) => (
        <Dropdown.Item
          key={key}
          active={key === value}
          onClick={() => onPick(key)}
        >
          {label}
        </Dropdown.Item>
      ))}
    </Dropdown>
  );
}

const two = (number: number) => String(number).padStart(2, '0');

function When({
  routine: { when, time },
  onChange,
}: {
  routine: Routine;
  onChange: (next: Partial<Routine>) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const at = new Date(2027, 9, 7);
  at.setMinutes(Math.round(hoursIn(time) * 60));
  return (
    <Popover
      className="word"
      position="auto"
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button className="word-press">
          <Icon name="clock" variant="regular" size="small" />
          <span>
            <span className="is-sr-only">Starts at: </span>
            {when === 'time' ? clockOf(time) : WHENS[when]}
          </span>
          <Icon name="chevron-down" size="small" className="word-caret" />
        </Button>
      }
    >
      <Popover.Header>What starts it</Popover.Header>
      <Popover.Body>
        <Select
          label="It starts at"
          isFullwidth
          value={when}
          onChange={event =>
            onChange({ when: event.target.value as Routine['when'] })
          }
        >
          {Object.entries(WHENS).map(([value, label]) => (
            <option key={value} value={value}>
              {label[0].toUpperCase() + label.slice(1)}
            </option>
          ))}
        </Select>
        {when === 'time' && (
          <TimeInput
            label="Time"
            value={at}
            openOnFocus={false}
            hourFormat="12"
            incrementMinutes={5}
            onChange={next => {
              if (next)
                onChange({
                  time: `${two(next.getHours())}:${two(next.getMinutes())}`,
                });
            }}
          />
        )}
      </Popover.Body>
      <Popover.Footer>
        <Popover.Close color="primary">Done</Popover.Close>
      </Popover.Footer>
    </Popover>
  );
}

const DAY_WORDS = Object.fromEntries(
  Object.entries(DAYS).map(([key, { label }]) => [key, label])
) as Record<Routine['days'], string>;

/** "When it’s 10:30 PM on every night and someone’s home, do this:" */
export function Sentence({
  routine,
  onChange,
}: {
  routine: Routine;
  onChange: (next: Partial<Routine>) => void;
}) {
  const isTimed = !['leak', 'hand'].includes(routine.when);
  return (
    <div className="sentence">
      <span>{isTimed ? 'When it’s' : 'When'}</span>
      <When routine={routine} onChange={onChange} />
      {isTimed && (
        <>
          {routine.days !== 'every' && <span>on</span>}
          <Word
            what="Days"
            value={routine.days}
            options={DAY_WORDS}
            onPick={days => onChange({ days })}
          />
        </>
      )}
      <span>and</span>
      {/* The comma stays with its word when the line breaks. */}
      <span className="word-end">
        <Word
          icon="users"
          what="Who’s in"
          value={routine.who}
          options={WHO}
          onPick={who => onChange({ who })}
        />
        ,
      </span>
      <span>do this:</span>
    </div>
  );
}

export const Unless = ({
  routine,
  onChange,
}: {
  routine: Routine;
  onChange: (next: Partial<Routine>) => void;
}) => (
  <div className="sentence">
    <span>unless</span>
    <Word
      icon="hand"
      what="What stops it"
      value={routine.unless}
      options={UNLESS}
      onPick={unless => onChange({ unless })}
    />
  </div>
);
