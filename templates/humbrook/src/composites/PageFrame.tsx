import { Outlet } from 'react-router';
import { useScrollPlace } from '../blocks/scroll-memory';
import { PhoneTabs } from './PhoneTabs';
import { useWidth } from './useWidth';

/** Room round a page that isn't a conversation, with the tabs on a phone. */
export function PageFrame() {
  const place = useScrollPlace();
  const isPhone = useWidth() === 'phone';
  return (
    <div className="page-frame">
      <div className="page-frame-room" ref={place}>
        <Outlet />
      </div>
      {isPhone && <PhoneTabs />}
    </div>
  );
}
