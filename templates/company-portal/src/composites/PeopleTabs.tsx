import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import { SegmentedControl } from '@allxsmith/bestax-bulma';

/** The directory, or who works with whom. */
export function PeopleTabs() {
  const { pathname, state } = useLocation();
  const how = useNavigationType();
  const navigate = useNavigate();
  // The other page has its own, which takes the keyboard from the one pressed.
  const tabsRef = useRef<HTMLDivElement>(null);
  const isFromTabs = state === 'tabs' && how !== 'POP';
  useEffect(() => {
    if (isFromTabs)
      tabsRef.current
        ?.querySelector<HTMLElement>('[aria-checked="true"]')
        ?.focus();
  }, [isFromTabs]);
  return (
    <div ref={tabsRef}>
      <SegmentedControl
        aria-label="View"
        color="primary"
        hasAddons
        value={pathname}
        onChange={to => void navigate(to, { state: 'tabs' })}
      >
        <SegmentedControl.Segment value="/people">
          Directory
        </SegmentedControl.Segment>
        <SegmentedControl.Segment value="/people/org">
          Who works with whom
        </SegmentedControl.Segment>
      </SegmentedControl>
    </div>
  );
}
