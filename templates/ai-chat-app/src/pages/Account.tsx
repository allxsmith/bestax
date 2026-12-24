import { Outlet } from 'react-router';
import { Block, ScrollArea } from '@allxsmith/bestax-bulma';
import { useScrollPlace } from '../blocks/scroll-memory';

/**
 * The auth kit's account pages inside the app's frame, which gives a page no
 * padding and no scroll of its own: each scrolls here, at the width and with
 * the space round it that Settings has. A link opens each at its top, and Back
 * returns to where it was left.
 */
export function AccountPage() {
  const place = useScrollPlace();
  return (
    <ScrollArea
      ref={place}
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
