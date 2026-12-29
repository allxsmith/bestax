import { NavLink } from 'react-router';
import { Icon } from '@allxsmith/bestax-bulma';

const TABS = [
  { to: '/app', icon: 'comment-dots', name: 'Talk', end: true },
  { to: '/app/you', icon: 'user', name: 'You' },
];

/** The two ends of the app, along the bottom of a phone. */
export function PhoneTabs() {
  return (
    <nav className="phone-tabs" aria-label="Humbrook">
      {TABS.map(({ name, icon, ...link }) => (
        <NavLink key={link.to} {...link}>
          <Icon name={icon} />
          {name}
        </NavLink>
      ))}
    </nav>
  );
}
