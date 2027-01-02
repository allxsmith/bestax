import { Link, useLocation } from 'react-router';
import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import { useWaiting } from './useTeamData';

/** The ends of the app, along the bottom of a phone. */
export function PhoneTabs() {
  const { pathname } = useLocation();
  const waiting = useWaiting();
  const tabs = [
    { to: '/app/needs-you', icon: 'hand', name: 'Needs you', count: waiting },
    { to: '/app', icon: 'comment-dots', name: 'Talk', count: 0 },
    { to: '/app/you', icon: 'user', name: 'You', count: 0 },
  ];
  // The pages with no tab of their own are reached from Talk's list.
  const active = tabs.find(({ to }) => to === pathname)?.to ?? '/app';
  return (
    <nav className="phone-tabs" aria-label="Humbrook">
      {tabs.map(({ to, icon, name, count }) => (
        <Link
          key={to}
          to={to}
          className={to === active ? 'is-active' : undefined}
          aria-current={to === pathname ? 'page' : undefined}
        >
          <span className="phone-tabs-icon">
            <Icon name={icon} />
            {count > 0 && (
              <Tag color="primary" isRounded aria-hidden="true">
                {count}
              </Tag>
            )}
          </span>
          <span>
            {name}
            {count > 0 && <Span visibility="sr-only">, {count} waiting</Span>}
          </span>
        </Link>
      ))}
    </nav>
  );
}
