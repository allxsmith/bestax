import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Kbd, Modal, Switch, toast } from '@allxsmith/bestax-bulma';
import { currentShelf, thingOf } from '../reading';
import { keepFocus } from './keepFocus';
import { useWork } from '../work';

export const KEYS: [keys: string[], what: string][] = [
  [['/'], 'Find anything'],
  [['N'], 'Add something'],
  [['J', 'K'], 'Down and up the list'],
  [['M'], 'Pick up, then arrows to move'],
  [['D'], 'Mark a day’s work done'],
  [['G', 'S'], 'Go to the shelf'],
  [['?'], 'Every shortcut'],
];

const MORE: [keys: string[], what: string][] = [
  [['G', 'P'], 'Go to the piles'],
  [['G', 'L'], 'Go to the list'],
  [['G', 'T'], 'Go to the timeline'],
  [['G', 'C'], 'Go to the calendar'],
  [['G', 'M'], 'Go to my work'],
];

const PLACES: Record<string, string> = {
  s: '/',
  p: '/piles',
  l: '/list',
  t: '/timeline',
  c: '/calendar',
  m: '/mine',
};

export const KeyList = ({ keys }: { keys: typeof KEYS }) => (
  <dl className="keys">
    {keys.map(([each, what]) => (
      <div key={what}>
        <dt>
          <Kbd>{each.join(' ')}</Kbd>
        </dt>
        <dd>{what}</dd>
      </div>
    ))}
  </dl>
);

/** Whether a press is somebody typing, or meant for a dialog that's open. */
const isTaken = (target: EventTarget | null) =>
  target instanceof Element &&
  (target.closest(
    'input:not([type="checkbox"]), textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"], [role="listbox"]'
  ) !== null ||
    document.querySelector('.modal.is-active') !== null);

/** The keys that work on every page, and the sheet that lists them. */
export function Keys({
  isOpen,
  onOpenChange,
  onFind,
  isOn,
  onTurn,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onFind: () => void;
  /** Whether they're on, which the sheet has a switch for. */
  isOn: boolean;
  onTurn: (isOn: boolean) => void;
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { board, send } = useWork();
  const wentRef = useRef(-Infinity);

  useEffect(() => {
    if (!isOn) return;
    const press = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTaken(event.target)
      )
        return;
      const key = event.key.toLowerCase();
      // Held down, only the keys that go through a list go on.
      if (event.repeat && key !== 'j' && key !== 'k') return;
      // The second of two keys, within a second and a half of a G.
      if (event.timeStamp - wentRef.current < 1500 && PLACES[key]) {
        wentRef.current = -Infinity;
        event.preventDefault();
        void navigate(PLACES[key]!);
        return;
      }
      wentRef.current = -Infinity;
      const on =
        document.activeElement?.closest<HTMLElement>('[data-thing]') ?? null;
      const thing = on && thingOf(board, Number(on.dataset.thing));
      if (key === 'g') wentRef.current = event.timeStamp;
      else if (key === '/' || key === 'n') onFind();
      else if (key === '?') onOpenChange(true);
      else if (key === 'j' || key === 'k') {
        const all = [
          ...document.querySelectorAll<HTMLElement>('main [data-thing]'),
        ].filter(each => each.checkVisibility());
        const at = on ? all.indexOf(on) : -1;
        const next = all[key === 'j' ? at + 1 : at < 0 ? 0 : at - 1];
        if (!next) return;
        // A row hands the focus to its link; a book takes it itself.
        (next.matches('button, a')
          ? next
          : next.querySelector<HTMLElement>('a, button')
        )?.focus();
      } else if (key === 'd' && thing && thing.stage !== 'done')
        keepFocus(
          on,
          send(
            to => to.finishDay(thing.n),
            thing.did + 1 < thing.days
              ? `${thing.did + 1} of ${thing.days} days of ${thing.title} are done.`
              : `${thing.title} is done.`
          )
        );
      else if (key === 'm' && thing && pathname !== '/piles') {
        const shelf = currentShelf(board);
        if (thing.shelf === shelf.id) void navigate(`/piles?pick=${thing.n}`);
        else
          toast.info(
            `“${thing.title}” isn’t on the ${shelf.name.toLowerCase()}, so it isn’t in a pile.`
          );
      } else return;
      event.preventDefault();
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, [board, isOn, navigate, onFind, onOpenChange, pathname, send]);

  return (
    <Modal
      active={isOpen}
      onClose={() => onOpenChange(false)}
      modalCardTitle="Every shortcut"
      portal
    >
      <KeyList keys={[...KEYS.slice(0, -1), ...MORE, KEYS.at(-1)!]} />
      <p className="keys-note is-quiet">
        M and D work on the book or the row you’re on.
      </p>
      <Switch checked={isOn} onChange={event => onTurn(event.target.checked)}>
        Use these keys
      </Switch>
    </Modal>
  );
}
