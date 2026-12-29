import { Outlet } from 'react-router';
import { Block } from '@allxsmith/bestax-bulma';
import { PhoneTabs } from './PhoneTabs';
import { useWidth } from './useWidth';

/** Room round a page that isn't a conversation, with the tabs on a phone. */
export function PageFrame() {
  const isPhone = useWidth() === 'phone';
  return (
    <div className="page-frame">
      <Block className="page-frame-room" p={isPhone ? '4' : '6'} mb="0">
        <Outlet />
      </Block>
      {isPhone && <PhoneTabs />}
    </div>
  );
}
