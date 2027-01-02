import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { Dropdown, Icon } from '@allxsmith/bestax-bulma';
import { IN_REACH, TABS } from '../site.ts';

const PLACES = [
  { to: '/', label: 'Purse', icon: 'house' },
  { to: IN_REACH, label: 'In reach', icon: 'globe' },
  { to: '/activity', label: 'Activity', icon: 'arrow-right-arrow-left' },
];
/** What the tabs have and the bar has no room for. */
const MORE = TABS.slice(2);

/** A phone's way around, within reach of a thumb. */
export function BottomBar({ isPurse }: { isPurse: boolean }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isMore = MORE.some(({ to }) => to === pathname);
  const at = isPurse ? '/' : pathname === '/' ? IN_REACH : pathname;
  return (
    <nav className="bottom-bar" aria-label="Your purse">
      {PLACES.map(({ to, label, icon }) => (
        <RouterLink
          key={to}
          to={to}
          className={to === at ? 'is-here' : undefined}
          aria-current={to === at ? 'page' : undefined}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </RouterLink>
      ))}
      <Dropdown
        up
        right
        className={isMore ? 'is-here' : undefined}
        label={
          <>
            <Icon name="bars" />
            <span>More</span>
          </>
        }
      >
        {MORE.map(({ to, label }) => (
          <Dropdown.Item
            key={to}
            as="button"
            active={to === pathname}
            onClick={() => void navigate(to)}
          >
            {label}
          </Dropdown.Item>
        ))}
      </Dropdown>
    </nav>
  );
}
