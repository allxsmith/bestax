import { useState } from 'react';
import { SegmentedControl } from '@allxsmith/bestax-bulma';
import { Entry } from '../composites/Entries';
import { Page, Sheet } from '../composites/Page';
import { Stage, stageLabel } from '../composites/Stage';
import { useDegrees } from '../data/settings';
import {
  clock,
  heatOf,
  hourOf,
  isLocked,
  isOpen,
  listed,
  litRooms,
  monthDay,
  ofType,
  useHome,
  weekday,
} from '../home';
import type { HappeningKind, Home } from '../hub';

const SHOWN: Record<string, { name: string; kinds: HappeningKind[] | null }> = {
  all: { name: 'All', kinds: null },
  doors: { name: 'Doors', kinds: ['door', 'person'] },
  people: { name: 'People', kinds: ['person'] },
  routines: { name: 'Routines', kinds: ['routine', 'heat'] },
};

/** The house at a moment, in a sentence. */
function useSentence() {
  const degrees = useDegrees();
  return (home: Home) => {
    const lit = litRooms(home);
    const blinds = ofType(home, 'blind');
    const down = blinds.filter(blind => blind.down).length;
    const heat = heatOf(home);
    const words = listed([
      isOpen(home, 'door')
        ? 'front door open'
        : isLocked(home)
          ? 'front door locked'
          : 'front door unlocked',
      ...(isOpen(home, 'garage') ? ['the garage open'] : []),
      lit.length === 0
        ? 'no lamps on'
        : lit.length < 3
          ? `${listed(lit.map(room => `the ${room.name.toLowerCase().replace(/^otto/, 'Otto')}`)).replace(/the Otto/, 'Otto')} lamps on`
          : `lamps on in ${lit.length} rooms`,
      ...(heat === undefined ? [] : [`heat set to ${degrees(heat)}`]),
      down === 0
        ? 'every blind up'
        : down === blinds.length
          ? 'every blind down'
          : `${down} blinds down`,
    ]);
    return `${words[0].toUpperCase()}${words.slice(1)}.`;
  };
}

export function History() {
  const { home, today, houseAt } = useHome();
  const sentence = useSentence();
  const [view, setView] = useState('all');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const kinds = SHOWN[view].kinds;
  const shown = today.filter(
    one => one.title && (!kinds || (one.kind && kinds.includes(one.kind)))
  );
  const picked = today.find(one => one.id === pickedId);
  const then = picked ? houseAt(hourOf(picked.at)) : home;
  return (
    <Page
      title="History"
      heading={`${weekday(home.at)}, ${monthDay(home.at)}`}
      lead="What happened, and why it happened. Press a line to see the house as it was."
      action={
        <SegmentedControl
          aria-label="Show"
          value={view}
          onChange={setView}
          mb="0"
        >
          {Object.entries(SHOWN).map(([value, { name }]) => (
            <SegmentedControl.Segment key={value} value={value}>
              {name}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <div className="then-and-list">
        <section className="then" aria-label="The house then">
          <Stage
            home={then}
            hasLabels
            isStill
            label={stageLabel(then)}
            className="is-plain"
          />
          <div className="then-words" role="status">
            <h2 className="then-title">
              {picked ? `The house at ${clock(then.at)}` : 'The house now'}
            </h2>
            <p className="quiet">{sentence(then)}</p>
          </div>
        </section>
        <Sheet>
          {shown.length ? (
            <ul className="entries is-pressed" role="list">
              {shown.map(one => (
                <Entry
                  key={one.id}
                  happening={one}
                  hasUndo
                  isPicked={one.id === pickedId}
                  wrap={words => (
                    <button
                      type="button"
                      className="entry-press"
                      aria-pressed={one.id === pickedId}
                      onClick={() =>
                        setPickedId(one.id === pickedId ? null : one.id)
                      }
                    >
                      {words}
                    </button>
                  )}
                />
              ))}
            </ul>
          ) : (
            <p className="quiet">Nothing of that kind today.</p>
          )}
        </Sheet>
      </div>
    </Page>
  );
}
