import { Outlet, useLocation } from 'react-router';
import { Block, ScrollArea } from '@allxsmith/bestax-bulma';

/**
 * The auth kit's account pages inside the app's frame, which gives a page no
 * padding and no scroll of its own: each scrolls here, at the width and with
 * the space round it that Settings has, and starts at its top.
 */
export function AccountPage() {
  const { pathname } = useLocation();
  return (
    <ScrollArea
      key={pathname}
      orientation="vertical"
      flexGrow="1"
      aria-label="Account"
      style={{ minHeight: 0 }}
    >
      <Block p="5" mx="auto" mb="0" style={{ maxWidth: '63rem' }}>
        <Outlet />
      </Block>
    </ScrollArea>
  );
}
