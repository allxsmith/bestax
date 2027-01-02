/**
 * A routine's steps, in order. A step moves by dragging its handle, or with the
 * handle's own menu, which a press or the keyboard opens.
 */
import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Dropdown,
  Icon,
  IconButton,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { useDegreeWords } from '../data/settings';
import { stepOf } from '../data/steps';
import { newId } from '../home/ids';

interface Said {
  id: string;
  words: string;
}
const sayIt = (said: Said) => said.words;

export function StepList({
  steps,
  onChange,
}: {
  steps: readonly string[];
  onChange: (steps: string[]) => void;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [dragged, setDragged] = useState<{ id: string; by: number } | null>(
    null
  );
  const [said, setSaid] = useState<Said[]>([]);
  const hasMovedRef = useRef(false);
  const inUnit = useDegreeWords();

  const say = (words: string) =>
    setSaid(was => [...was.slice(-3), { id: newId(), words }]);
  const nameOf = (id: string) => {
    const step = stepOf(id);
    return step ? inUnit(`${step.verb} ${step.what}`) : id;
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= steps.length || to === from) return;
    const next = [...steps];
    const [step] = next.splice(from, 1);
    next.splice(to, 0, step);
    onChange(next);
    // Moved by its menu, it can end up under the bar or off the screen.
    const list = listRef.current;
    requestAnimationFrame(() =>
      list?.children[to]?.scrollIntoView({ block: 'nearest' })
    );
    say(`${nameOf(step)} is now step ${to + 1} of ${steps.length}.`);
  };

  /** Follows the pointer down the list, and lands on the row it's let go over. */
  const grab = (id: string, from: number, down: ReactPointerEvent) => {
    hasMovedRef.current = false;
    if (down.button) return;
    const rows = [...(listRef.current?.children ?? [])].map(row =>
      row.getBoundingClientRect()
    );
    const start = down.clientY;
    const onMove = (event: PointerEvent) => {
      const by = event.clientY - start;
      if (!hasMovedRef.current && Math.abs(by) < 5) return;
      hasMovedRef.current = true;
      setDragged({ id, by });
    };
    const over = new AbortController();
    const { signal } = over;
    window.addEventListener('pointermove', onMove, { signal });
    window.addEventListener(
      'pointercancel',
      () => {
        over.abort();
        setDragged(null);
      },
      { signal }
    );
    window.addEventListener(
      'pointerup',
      event => {
        over.abort();
        setDragged(null);
        if (!hasMovedRef.current) return;
        // The click that ends a drag, if there is one, comes before this.
        setTimeout(() => {
          hasMovedRef.current = false;
        });
        const middle =
          rows[from].top + rows[from].height / 2 + event.clientY - start;
        const to = rows.findIndex(({ bottom }) => middle < bottom);
        move(from, to < 0 ? steps.length - 1 : to);
      },
      { signal }
    );
  };

  return (
    <>
      <ol className="steps-list" ref={listRef} role="list">
        {steps.map((id, at) => {
          const step = stepOf(id);
          if (!step) return null;
          const name = nameOf(id);
          const isDragged = dragged?.id === id;
          return (
            <li
              key={id}
              className={isDragged ? 'is-dragged' : undefined}
              style={
                isDragged
                  ? { transform: `translateY(${dragged.by}px)` }
                  : undefined
              }
            >
              <div
                className="step-handle"
                onPointerDown={event => grab(id, at, event)}
                onClickCapture={event => {
                  // A drag can end on the handle, which isn't a press of it.
                  if (hasMovedRef.current) event.stopPropagation();
                }}
              >
                <Dropdown
                  label={`Move: ${name}`}
                  icon={<Icon name="grip-vertical" />}
                  active={open === id}
                  onActiveChange={isOpen => setOpen(isOpen ? id : null)}
                >
                  <Dropdown.Item
                    disabled={at === 0}
                    onClick={() => move(at, at - 1)}
                  >
                    Move up
                  </Dropdown.Item>
                  <Dropdown.Item
                    disabled={at === steps.length - 1}
                    onClick={() => move(at, at + 1)}
                  >
                    Move down
                  </Dropdown.Item>
                </Dropdown>
              </div>
              <Icon name={step.icon} className="row-icon" />
              <span className="row-words">
                <span>
                  <strong>{step.verb}</strong> {inUnit(step.what)}
                </span>
                {step.note && <span className="quiet">{step.note}</span>}
              </span>
              <IconButton
                color="ghost"
                icon={<Icon name="xmark" />}
                aria-label={`Remove: ${name}`}
                onClick={() => {
                  onChange(steps.filter(one => one !== id));
                  say(`${name} removed.`);
                  const list = listRef.current;
                  requestAnimationFrame(() =>
                    focusIfLost(
                      list?.querySelectorAll<HTMLElement>(
                        ':scope > li > button'
                      )[Math.min(at, steps.length - 2)] ??
                        document.querySelector<HTMLElement>('.add-step button')
                    )
                  );
                }}
              />
            </li>
          );
        })}
      </ol>
      <StatusRegion items={said} describe={sayIt} />
    </>
  );
}
