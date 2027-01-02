import { Button, Icon, Title } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';
import { changesOf } from '../data/steps';
import {
  byCasey,
  checksOf,
  count,
  isLocked,
  isOn,
  isOpen,
  litRooms,
  ofType,
  useHome,
} from '../home';
import { needed } from '../home/changes';
import type { Home } from '../hub';

function summary(home: Home): string[] {
  const doors =
    Number(isOpen(home, 'garage')) +
    Number(isOpen(home, 'door') || !isLocked(home));
  const windows = ofType(home, 'window').filter(one => one.open).length;
  const lit = litRooms(home).length;
  // The first two are the title, and the list under it has the rest.
  const lines = [
    ...(doors ? [`${count(doors, 'door')} open`] : []),
    ...(windows ? [`${count(windows, 'window')} open`] : []),
    ...(lit ? [`${count(lit, 'room')} lit`] : []),
    ...(isOn(home, 'oven') ? ['the oven’s on'] : []),
  ];
  return lines.length ? lines : ['All shut, all off'];
}

const SHUT = ['garage-close', 'front-lock', 'oven-off', 'lamps-off'];

export const beforeBed = defineWidget({
  id: 'before-bed',
  name: 'Before bed',
  about: 'What’s still open or on, and one press to shut it.',
  icon: 'moon',
  sizes: ['tall'],
  component: function BeforeBed() {
    const { home, run } = useHome();
    const checks = checksOf(home);
    const shutting = needed(home, changesOf(SHUT, home));
    const [first, second] = summary(home);
    return (
      <div className="list-tile">
        <Title as="p" size="4" mb="3">
          {first[0].toUpperCase() + first.slice(1)}
          {second && (
            <>
              ,<br />
              {second}
            </>
          )}
        </Title>
        <ul className="checks" role="list">
          {checks.map(({ name, state, isGood }) => (
            <li key={name}>
              <Icon
                name={isGood ? 'circle-check' : 'circle-exclamation'}
                className={isGood ? 'is-well' : 'is-amiss'}
              />
              <span>{name}</span>
              <span className="quiet">{state}</span>
            </li>
          ))}
        </ul>
        <Button
          color="primary"
          isFullwidth
          disabled={!shutting.length}
          onClick={() =>
            void run(shutting, byCasey('routine', 'Everything shut and off'))
          }
        >
          Shut it all
        </Button>
      </div>
    );
  },
});
