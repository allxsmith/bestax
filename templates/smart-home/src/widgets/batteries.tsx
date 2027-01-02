import { Link } from 'react-router';
import { Title } from '@allxsmith/bestax-bulma';
import { defineWidget, number } from '../blocks/widget-board';
import { useDevices } from '../data/settings';
import { count, roomOf, useHome } from '../home';

export const batteries = defineWidget({
  id: 'batteries',
  name: 'Batteries',
  about: 'The ones running out.',
  icon: 'battery-quarter',
  sizes: ['small', 'tall'],
  settings: {
    under: number('Under, in percent', 40, { min: 5, max: 90, step: 5 }),
  },
  component: function Batteries({ settings: { under }, size }) {
    const { home } = useHome();
    const low = useDevices()
      .filter(({ battery }) => battery !== undefined && battery < under)
      .sort((a, b) => (a.battery ?? 0) - (b.battery ?? 0));
    if (size === 'small')
      return (
        <>
          <Title as="p" size="4" mb="0">
            {low.length ? `${low.length} running low` : 'All good'}
          </Title>
          <p className="quiet">
            {low.length
              ? `${roomOf(home, low[0].roomId)?.name}, ${low[0].battery}%`
              : `None under ${under}%`}
          </p>
        </>
      );
    return (
      <div className="list-tile">
        <ul
          className="agenda is-stacked"
          role="list"
          aria-label={count(low.length, 'battery', 'batteries')}
        >
          {low.map(device => (
            <li key={device.id}>
              <span>
                {roomOf(home, device.roomId)?.name}, {device.name.toLowerCase()}
              </span>
              <span className="quiet">{device.battery}%</span>
            </li>
          ))}
          {!low.length && <li>None under {under}%.</li>}
        </ul>
        <Link className="text-link" to="/settings">
          All the devices
        </Link>
      </div>
    );
  },
});
