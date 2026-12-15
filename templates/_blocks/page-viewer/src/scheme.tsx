// Stand-in until the color-scheme block lands; the viewer reads and sets
// the scheme through that block's store then.
import { useSyncExternalStore } from 'react';
import { Icon, SegmentedControl } from '@allxsmith/bestax-bulma';

const DARK = '(prefers-color-scheme: dark)';

function subscribe(listener: () => void) {
  const query = window.matchMedia(DARK);
  query.addEventListener('change', listener);
  const watch = new MutationObserver(listener);
  watch.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => {
    query.removeEventListener('change', listener);
    watch.disconnect();
  };
}

const inEffect = () => {
  const set = document.documentElement.dataset.theme;
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia(DARK).matches ? 'dark' : 'light';
};

const mode = () => {
  const set = document.documentElement.dataset.theme;
  return set === 'light' || set === 'dark' ? set : 'system';
};

export function useSchemeInEffect() {
  return useSyncExternalStore(subscribe, inEffect);
}

export function SchemeSwitch() {
  const value = useSyncExternalStore(subscribe, mode);
  return (
    <SegmentedControl
      aria-label="Color scheme"
      size="small"
      color="primary"
      value={value}
      onChange={next => {
        if (next === 'system') delete document.documentElement.dataset.theme;
        else document.documentElement.dataset.theme = next;
      }}
    >
      <SegmentedControl.Segment value="light">
        <Icon name="sun" variant="regular" />
        <span>Light</span>
      </SegmentedControl.Segment>
      <SegmentedControl.Segment value="dark">
        <Icon name="moon" variant="regular" />
        <span>Dark</span>
      </SegmentedControl.Segment>
      <SegmentedControl.Segment value="system">
        <Icon name="desktop" />
        <span>Auto</span>
      </SegmentedControl.Segment>
    </SegmentedControl>
  );
}
