import { Link } from 'react-router';
import { Title } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';
import { hoursOf, isGoodOn, usePasses } from '../data/people';
import { count, useHome } from '../home';

export const keys = defineWidget({
  id: 'keys',
  name: 'Who’s got a key',
  about: 'Passes good today.',
  icon: 'key',
  sizes: ['small', 'tall'],
  component: function Keys({ size }) {
    const { now } = useHome();
    const good = usePasses().passes.filter(pass => isGoodOn(pass, now));
    if (size === 'small')
      return (
        <>
          <Title as="p" size="4" mb="0">
            {count(good.length, 'pass', 'passes')} today
          </Title>
          <p className="quiet">
            {good.map(pass => pass.name.split(' ')[0]).join(', ') ||
              'Family only'}
          </p>
        </>
      );
    return (
      <div className="list-tile">
        <ul className="agenda is-stacked" role="list">
          {good.map(pass => (
            <li key={pass.id}>
              <span>{pass.name}</span>
              <span className="quiet">{hoursOf(pass)}</span>
            </li>
          ))}
          {!good.length && <li>Family only today.</li>}
        </ul>
        <Link className="text-link" to="/people">
          All the passes
        </Link>
      </div>
    );
  },
});
