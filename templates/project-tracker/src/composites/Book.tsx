import {
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactElement,
  type Ref,
} from 'react';
import { useNavigate } from 'react-router';
import { Button, Icon, Popover } from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import {
  areaOf,
  didOf,
  dueWords,
  isLate,
  needsFirst,
  personOf,
  spoken,
} from '../reading';
import { useWork } from '../work';
import { firstName, many } from '../write';
import { Face } from './art';
import { NextStep } from './NextStep';

/** How tall a standing book is. It says nothing: real shelves are uneven. */
export const heightOf = ({ n }: Thing, least = 232, step = 15) =>
  least + ((n * 37) % 5) * step;

/** How far a late book is pulled up, and one that's open. */
export const LIFT = { late: 18, open: 46 };

type BookButton = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
};

/** What every drawing of a book takes: its color and how much of it is done. */
export const useBookColors = () => {
  const { board } = useWork();
  return (thing: Thing) =>
    ({
      '--area': areaOf(board, thing.area).color,
      '--part': `${(didOf(thing) / thing.days) * 100}%`,
    }) as CSSProperties;
};

/** The count at its foot: a tick, 2 of 3 days, or just the days. */
const Size = ({ thing }: { thing: Thing }) => (
  <span className="book-size">
    {thing.stage === 'done' ? (
      <Icon name="check" />
    ) : thing.did ? (
      `${thing.did}/${thing.days}`
    ) : (
      thing.days
    )}
  </span>
);

/** A standing book, as wide as the days it takes, filled as far as it's done. */
export function Spine({
  thing,
  unit,
  height = heightOf(thing),
  isOpen = false,
  ...button
}: BookButton & {
  thing: Thing;
  /** The width of a day. */
  unit: number;
  height?: number;
  isOpen?: boolean;
}) {
  const { board } = useWork();
  const colors = useBookColors();
  const width = thing.days * unit;
  const isTied = needsFirst(board, thing).some(
    ({ shelf }) => shelf === thing.shelf
  );
  return (
    <button
      type="button"
      {...button}
      data-thing={thing.n}
      aria-label={spoken(board, thing)}
      className={`spine${width < 34 ? ' is-thin' : ''}${width > 58 && thing.title.length < 21 ? ' is-wide' : ''}`}
      style={{
        ...colors(thing),
        width,
        height,
        marginBottom: isOpen ? LIFT.open : isLate(board, thing) ? LIFT.late : 0,
      }}
    >
      <span className="spine-cover">
        <span className="spine-fill" />
        <span className="spine-label">
          <span>{thing.title}</span>
        </span>
        <Size thing={thing} />
      </span>
      {isTied ? (
        <svg className="spine-tie" width={width} height={height}>
          <path
            d={`M-1 ${height - 42}H${width + 1}M-1 21H${width + 1}`}
            strokeWidth={3}
          />
          <path
            d={`M${width / 2} 21c-12-12-18 4 0 0c18 4 12-12 0 0l-6 12M${width / 2} 21l7 11`}
            strokeWidth={2.4}
          />
        </svg>
      ) : null}
    </button>
  );
}

/** A book lying down, as tall as the days it takes. */
export function Flat({
  thing,
  unit,
  hasFace = true,
  className = '',
  ...button
}: BookButton & { thing: Thing; unit: number; hasFace?: boolean }) {
  const { board } = useWork();
  const colors = useBookColors();
  const late = isLate(board, thing);
  const nudge = ((thing.n * 29) % 4) * 5;
  return (
    <button
      type="button"
      {...button}
      data-thing={thing.n}
      aria-label={spoken(board, thing)}
      className={`flat ${className}`}
      style={{
        ...colors(thing),
        height: Math.max(thing.days * unit, 26),
        paddingLeft: nudge,
        paddingRight: 15 - nudge,
      }}
    >
      <span className="flat-cover">
        <span className="flat-fill" />
        <span
          className={`flat-label${thing.title.length > 21 || late ? ' is-long' : ''}`}
        >
          <span>{thing.title}</span>
        </span>
        {late ? <span className="flat-late">Late</span> : null}
        {hasFace ? (
          <span className="flat-end">
            <Size thing={thing} />
            <Face person={personOf(board, thing.who)} size={22} />
          </span>
        ) : null}
      </span>
    </button>
  );
}

/** What a book says when it's pulled out: whose it is, when, and what's next. */
export function BookPopover({
  thing,
  children,
  onOpenChange,
  onPickUp,
}: {
  thing: Thing;
  children: ReactElement;
  onOpenChange?: (isOpen: boolean) => void;
  /** Picks the book up to move it, where that can be done. */
  onPickUp?: () => void;
}) {
  const { board } = useWork();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const person = personOf(board, thing.who);
  return (
    <Popover
      className="book-place"
      position="auto"
      contentClassName="book-popover"
      trigger={children}
      open={isOpen}
      onOpenChange={next => {
        setIsOpen(next);
        onOpenChange?.(next);
      }}
      appendToBody
    >
      <Popover.Body>
        <p className="is-quiet is-small">
          {areaOf(board, thing.area).name}, number {thing.n}
        </p>
        <Popover.Header>{thing.title}</Popover.Header>
        <p className="book-who">
          <Face person={person} size={24} />
          <span>
            {firstName(person.name)}, {many(thing.days, 'day')},{' '}
            <strong className={isLate(board, thing) ? 'is-late' : undefined}>
              {dueWords(board, thing)}
            </strong>
          </span>
        </p>
        <div className="book-actions">
          <NextStep thing={thing} isShort />
          <Button onClick={() => void navigate(`/things/${thing.n}`)} isRounded>
            Open
          </Button>
          {onPickUp ? (
            <Button
              isRounded
              onClick={() => {
                setIsOpen(false);
                onPickUp();
              }}
            >
              Pick it up
            </Button>
          ) : null}
        </div>
      </Popover.Body>
    </Popover>
  );
}
