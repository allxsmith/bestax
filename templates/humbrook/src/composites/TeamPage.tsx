import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { useScrollPlace } from '../blocks/scroll-memory';
import { PauseTeam, PausedNotice } from '../blocks/scripted-team';
import { PhoneTabs } from './PhoneTabs';
import { useWidth } from './useWidth';

/** A page beside the channels: a head like theirs, and room that scrolls. */
export function TeamPage({
  icon,
  name,
  about,
  isTab = false,
  backTo = '/app',
  actions,
  aside,
  foot,
  children,
}: {
  icon: string;
  name: string;
  /** One line under the name. */
  about: string;
  /** Whether a phone's tabs lead here, so it needs no way back. */
  isTab?: boolean;
  /** Where a phone's way back leads. */
  backTo?: string;
  /** What can be done from the page's head. */
  actions?: ReactNode;
  /** What stands still beside the page on a wide window. */
  aside?: ReactNode;
  /** What stays at the foot of the page, in place of a phone's tabs. */
  foot?: ReactNode;
  children: ReactNode;
}) {
  const width = useWidth();
  const place = useScrollPlace();
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => focusIfLost(headRef.current?.querySelector('h1')), []);

  return (
    <div className="conversation">
      <Flex
        as="header"
        className="conversation-head"
        alignItems="center"
        gap="2"
      >
        {width === 'phone' && !isTab && (
          <IconButton
            as={Link}
            to={backTo}
            color="ghost"
            icon={<Icon name="chevron-left" />}
            aria-label={
              backTo === '/app' ? 'Back to the list' : 'Back to the agenda'
            }
          />
        )}
        <span className="conversation-icon" aria-hidden="true">
          <Icon name={icon} />
        </span>
        <div className="conversation-name" ref={headRef}>
          <Title as="h1" tabIndex={-1} textSize="5" mb="0">
            {name}
          </Title>
          <Paragraph textSize="7" className="is-quiet" mb="0">
            {about}
          </Paragraph>
        </div>
        {actions}
        <PauseTeam className="conversation-pause" />
      </Flex>
      <div className="team-page">
        {aside}
        <div className="team-page-room" ref={place}>
          <PausedNotice mb="4" />
          {children}
        </div>
      </div>
      {foot && <div className="team-page-foot">{foot}</div>}
      {width === 'phone' && !foot && <PhoneTabs />}
    </div>
  );
}
