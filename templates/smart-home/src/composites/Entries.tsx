import type { ReactNode } from 'react';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import type { Happening, HappeningKind } from '../hub';
import { clock, useHome } from '../home';
import { needed, withoutUnlocking } from '../home/changes';
import { useDegreeWords } from '../data/settings';

const ICONS: Record<HappeningKind, string> = {
  door: 'door-open',
  lamp: 'lightbulb',
  heat: 'temperature-half',
  camera: 'box',
  routine: 'wand-magic-sparkles',
  machine: 'shirt',
  person: 'key',
};

/** One thing that happened: what, when and why, with a way back where there is one. */
export function Entry({
  happening,
  wrap = words => words,
  hasUndo,
  isPicked,
}: {
  happening: Happening;
  /** Makes its words a button, on a page where a line can be pressed. */
  wrap?: (words: ReactNode) => ReactNode;
  hasUndo?: boolean;
  isPicked?: boolean;
}) {
  const { home, run } = useHome();
  const inUnit = useDegreeWords();
  const { kind = 'door', title, because, at, undo } = happening;
  // A way back that would change nothing has been taken already.
  const back = undo ? needed(home, withoutUnlocking(undo.changes)) : [];
  return (
    <li className={`entry${isPicked ? ' is-picked' : ''}`}>
      <Icon
        name={title?.startsWith('Oven') ? 'fire-burner' : ICONS[kind]}
        className={`tile-icon${kind === 'lamp' ? ' is-lit' : ''}`}
      />
      <div className="entry-words">
        {wrap(
          <>
            <span className="entry-line">
              <strong>{title && inUnit(title)}</strong>
              <span className="quiet">{clock(at)}</span>
            </span>
            <span className="quiet">{because}</span>
          </>
        )}
        {hasUndo && undo && back.length > 0 && (
          <Button
            mt="2"
            onClick={() =>
              void run(back, {
                kind,
                title:
                  undo.label === 'Close it'
                    ? 'Garage door closed'
                    : `Put back: ${title}`,
                because: 'Casey, from the history.',
              })
            }
          >
            {undo.label}
          </Button>
        )}
      </div>
    </li>
  );
}
