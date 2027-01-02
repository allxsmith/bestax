import { Button, type ButtonProps } from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import { needsFirst } from '../reading';
import { useWork } from '../work';
import { keepFocus } from './keepFocus';

/** The one button for what comes next: start it, count a day, or finish it. */
export function NextStep({
  thing,
  isShort = false,
  size,
  isPlain = false,
}: {
  thing: Thing;
  isShort?: boolean;
  size?: ButtonProps['size'];
  /** For one of several on a page. */
  isPlain?: boolean;
}) {
  const { board, send } = useWork();
  if (thing.stage === 'done') return null;
  const isTied = needsFirst(board, thing).length > 0;
  const [text, go] =
    thing.stage === 'todo'
      ? ([
          isTied ? 'Start it anyway' : isShort ? 'Start' : 'Start it',
          () =>
            send(
              to => to.move([thing.n], { stage: 'doing' }),
              `${thing.title} is in hand.`
            ),
        ] as const)
      : thing.did + 1 < thing.days
        ? ([
            'Count a day done',
            () =>
              send(
                to => to.finishDay(thing.n),
                `${thing.did + 1} of ${thing.days} days of ${thing.title} are done.`
              ),
          ] as const)
        : ([
            'It’s done',
            () => send(to => to.finishDay(thing.n), `${thing.title} is done.`),
          ] as const);
  return (
    <Button
      color={isPlain ? undefined : 'primary'}
      isRounded
      size={size}
      onClick={event => void keepFocus(event.currentTarget, go())}
      aria-label={isShort ? `${text}: ${thing.title}` : undefined}
    >
      {text}
    </Button>
  );
}
