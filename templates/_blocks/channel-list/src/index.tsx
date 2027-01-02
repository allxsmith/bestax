/**
 * A team chat's list, for an AppFrame's nav column: the team, the places of
 * your own (what needs you, an agenda), the channels, the people and the
 * helpers, and the team's clocks at the foot. It says what is live and what
 * is unread in words as well as marks. A visitor drags the column's edge, or
 * moves it with the arrow keys, and folded it's a rail of the same links as
 * icons. It holds no team: hand it plain data.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './channel-list.css';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  AppFrame,
  Avatar,
  Badge,
  Block,
  Button,
  Flex,
  Icon,
  IconButton,
  Menu,
  Span,
  Strong,
  Tag,
  useAppFrame,
  type AppFrameNavProps,
} from '@allxsmith/bestax-bulma';

/** Which mark a person's picture carries. */
export type PresenceState = 'here' | 'call' | 'quiet' | 'away';

/** A place of your own, over the channels. */
export interface ListPlace {
  id: string;
  name: string;
  /** A Font Awesome icon's name. */
  icon: string;
  to: string;
  /** How many things wait there. */
  count?: number;
}

export interface ListChannel {
  id: string;
  name: string;
  /** A Font Awesome icon's name. */
  icon: string;
  to: string;
  isUnread?: boolean;
  /** How many unread messages name you. */
  mentions?: number;
  /** The call that's live in it, "Label proof", and how long, "1:15". */
  live?: { title: string; time: string };
  /** Whether you asked it not to call for you. */
  isQuiet?: boolean;
}

export interface ListPerson {
  id: string;
  name: string;
  to: string;
  state: PresenceState;
  /** What they're doing: "Loading vans, slow to reply". */
  now?: string;
  /** Unread messages from them. */
  unread?: number;
  /** Their picture. Left out, it's their initials. */
  picture?: ReactNode;
}

export interface ListHelper {
  id: string;
  name: string;
  to: string;
  /** What it is: "AI, suggests", or "Automatic". */
  about: string;
  /** A Font Awesome icon's name. @defaultValue 'robot' */
  icon?: string;
}

/** The words the list draws, each with its English default. */
export interface ChannelListLabels {
  find?: string;
  channels?: string;
  people?: string;
  helpers?: string;
  addChannel?: string;
  addPerson?: string;
  unread?: string;
  quiet?: string;
  live?: string;
  mentions?: (count: number) => string;
  messages?: (count: number) => string;
  waiting?: (count: number) => string;
  states?: Partial<Record<PresenceState, string>>;
}

const STATES: Record<PresenceState, string> = {
  here: 'here',
  call: 'in the call',
  quiet: 'slow to reply',
  away: 'away',
};

const LABELS = {
  find: 'Find',
  channels: 'Channels',
  people: 'People',
  helpers: 'Helpers',
  addChannel: 'Make a channel',
  addPerson: 'Invite people',
  unread: 'unread',
  quiet: 'quiet',
  live: 'Live',
  mentions: (count: number) =>
    `${count} ${count === 1 ? 'message names' : 'messages name'} you`,
  messages: (count: number) =>
    `${count} new ${count === 1 ? 'message' : 'messages'}`,
  waiting: (count: number) => `${count} waiting`,
};

type Labels = typeof LABELS & { states: Record<PresenceState, string> };

export interface ChannelListProps {
  /** The team, at the top. */
  team: { name: string; detail?: string; mark?: ReactNode };
  places?: ListPlace[];
  channels: ListChannel[];
  people?: ListPerson[];
  helpers?: ListHelper[];
  /** The id of the place, channel, person or helper that's open. */
  activeId?: string | null;
  /** The time where each part of the team is. */
  clocks?: { name: string; time: string }[];
  /** Opens the search. Left out, the list has no Find button. */
  onFind?: () => void;
  /** Makes a channel, from a button by their heading. Left out, there's none. */
  onAddChannel?: () => void;
  /** Adds someone to the team, from a button by the people's heading. */
  onAddPerson?: () => void;
  labels?: ChannelListLabels;
}

// No helper clips a line with an ellipsis.
const ONE_LINE = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  minWidth: 0,
} as const;

/** Words for a screen reader, after a name, where a sighted visitor has a mark. */
const Said = ({ children }: { children: ReactNode }) => (
  <Span visibility="sr-only">, {children}</Span>
);

/** Bars that stand for a live call. The words beside them say it. */
const Bars = () => (
  <span className="channel-list-bars" aria-hidden="true">
    <span />
    <span />
    <span />
  </span>
);

const Count = ({ children }: { children: ReactNode }) => (
  <Tag color="primary" isRounded mb="0" aria-hidden="true">
    {children}
  </Tag>
);

/** A person's picture with the mark of how they are, each a shape of its own. */
export function PersonPicture({
  person,
  size = 24,
}: {
  person: Pick<ListPerson, 'name' | 'state' | 'picture'>;
  size?: number;
}) {
  return (
    <span
      className="channel-list-picture"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {person.picture ?? <Avatar name={person.name} size={size} />}
      <span className={`channel-list-state is-${person.state}`} />
    </span>
  );
}

/**
 * A row: its icon, its name, and what it has to say. In the rail only the
 * icon shows, so the row's mark sits on the icon there, and the whole of the
 * words is the icon's name and its tooltip.
 */
function Row({
  to,
  active,
  icon,
  mark,
  name,
  isStrong,
  isQuiet,
  detail,
  end,
  said,
}: {
  to: string;
  active: boolean;
  icon: ReactNode;
  /** The mark the icon wears in the rail. */
  mark?: ReactNode;
  name: string;
  isStrong?: boolean;
  isQuiet?: boolean;
  /** A second line. */
  detail?: ReactNode;
  /** What stands at the row's end. */
  end?: ReactNode;
  /** What the marks mean, for a screen reader. */
  said?: string[];
}) {
  const frame = useAppFrame();
  const isRail = Boolean(frame?.navCollapsed && !frame.isDrawer);
  return (
    <Menu.Item
      as={Link}
      to={to}
      active={active}
      aria-current={active ? 'page' : undefined}
      icon={
        <span className="channel-list-icon">
          {icon}
          {isRail && mark && (
            <span className="channel-list-mark" aria-hidden="true">
              {mark}
            </span>
          )}
        </span>
      }
    >
      <span className="channel-list-row">
        <Span
          textWeight={isStrong ? 'semibold' : undefined}
          textColor={isQuiet && !active ? 'grey' : undefined}
          style={ONE_LINE}
        >
          {name}
        </Span>
        {!isRail && end}
        {/* In the rail this is the icon's tooltip, so it's all in words. */}
        {said?.map(words =>
          isRail ? (
            <span key={words} className="channel-list-said">
              , {words}
            </span>
          ) : (
            <Said key={words}>{words}</Said>
          )
        )}
        {detail && <span className="channel-list-detail">{detail}</span>}
      </span>
    </Menu.Item>
  );
}

/** A heading in the list, with the button that adds to what's under it. */
function Heading({
  children,
  add,
  onAdd,
}: {
  children: ReactNode;
  add: string;
  onAdd?: () => void;
}) {
  const frame = useAppFrame();
  const isRail = Boolean(frame?.navCollapsed && !frame.isDrawer);
  if (!onAdd || isRail) return <Menu.Label>{children}</Menu.Label>;
  return (
    <div className="channel-list-heading">
      <Menu.Label>{children}</Menu.Label>
      <IconButton
        size="small"
        color="ghost"
        icon={<Icon name="plus" />}
        aria-label={add}
        onClick={onAdd}
      />
    </div>
  );
}

/** The list. Put it in a `ChannelNav`, or in any `AppFrame.Nav rail`. */
export function ChannelList({
  team,
  places = [],
  channels,
  people = [],
  helpers = [],
  activeId,
  clocks = [],
  onFind,
  onAddChannel,
  onAddPerson,
  labels: labelsProp,
}: ChannelListProps) {
  const labels: Labels = {
    ...LABELS,
    ...labelsProp,
    states: { ...STATES, ...labelsProp?.states },
  };
  const frame = useAppFrame();
  const isRail = Boolean(frame?.navCollapsed && !frame.isDrawer);

  return (
    <Flex
      flexDirection="column"
      className={`channel-list${isRail ? ' is-rail' : ''}`}
    >
      <Flex alignItems="center" gap="2" mb="3" className="channel-list-team">
        {team.mark}
        {!isRail && (
          <Span style={{ minWidth: 0, lineHeight: 1.25 }}>
            <Strong display="block" style={ONE_LINE}>
              {team.name}
            </Strong>
            {team.detail && (
              <Span display="block" textSize="7" textColor="grey">
                {team.detail}
              </Span>
            )}
          </Span>
        )}
      </Flex>
      {onFind && !isRail && (
        <Button
          isFullwidth
          className="channel-list-find"
          mb="3"
          onClick={onFind}
        >
          <Icon name="magnifying-glass" size="small" />
          <span>{labels.find}</span>
        </Button>
      )}
      <Menu aria-label={team.name}>
        {(places.length > 0 || (onFind && isRail)) && (
          <Menu.List>
            {onFind && isRail && (
              <Menu.Item
                as="button"
                icon={<Icon name="magnifying-glass" size="small" />}
                onClick={onFind}
              >
                {labels.find}
              </Menu.Item>
            )}
            {places.map(place => (
              <Row
                key={place.id}
                to={place.to}
                active={place.id === activeId}
                icon={<Icon name={place.icon} size="small" />}
                name={place.name}
                isStrong={Boolean(place.count)}
                mark={place.count ? <Count>{place.count}</Count> : undefined}
                end={place.count ? <Count>{place.count}</Count> : undefined}
                said={place.count ? [labels.waiting(place.count)] : []}
              />
            ))}
          </Menu.List>
        )}
        <Heading add={labels.addChannel} onAdd={onAddChannel}>
          {labels.channels}
        </Heading>
        <Menu.List>
          {channels.map(channel => {
            const count = channel.mentions ? (
              <Count>@{channel.mentions}</Count>
            ) : undefined;
            const dot = channel.isUnread ? (
              <Badge dot color="primary" aria-hidden="true" />
            ) : undefined;
            return (
              <Row
                key={channel.id}
                to={channel.to}
                active={channel.id === activeId}
                icon={<Icon name={channel.icon} size="small" />}
                name={channel.name}
                isStrong={channel.isUnread || Boolean(channel.mentions)}
                isQuiet={channel.isQuiet}
                mark={channel.live ? <Bars /> : (count ?? dot)}
                end={
                  count ??
                  dot ??
                  (channel.isQuiet ? (
                    <Icon
                      name="bell-slash"
                      size="small"
                      textSize="7"
                      textColor="grey"
                    />
                  ) : undefined)
                }
                said={[
                  ...(channel.mentions
                    ? [labels.mentions(channel.mentions)]
                    : channel.isUnread
                      ? [labels.unread]
                      : []),
                  ...(channel.isQuiet ? [labels.quiet] : []),
                ]}
                detail={
                  channel.live && (
                    <>
                      <Bars />
                      <span style={ONE_LINE}>
                        {labels.live}: {channel.live.title}, {channel.live.time}
                      </span>
                    </>
                  )
                }
              />
            );
          })}
        </Menu.List>
        {people.length > 0 && (
          <>
            <Heading add={labels.addPerson} onAdd={onAddPerson}>
              {labels.people}
            </Heading>
            <Menu.List>
              {people.map(person => (
                <Row
                  key={person.id}
                  to={person.to}
                  active={person.id === activeId}
                  icon={<PersonPicture person={person} />}
                  name={person.name}
                  isStrong={Boolean(person.unread)}
                  mark={
                    person.unread ? <Count>{person.unread}</Count> : undefined
                  }
                  end={
                    person.unread ? <Count>{person.unread}</Count> : undefined
                  }
                  said={[
                    person.now ?? labels.states[person.state],
                    ...(person.unread ? [labels.messages(person.unread)] : []),
                  ]}
                />
              ))}
            </Menu.List>
          </>
        )}
        {helpers.length > 0 && (
          <>
            <Menu.Label>{labels.helpers}</Menu.Label>
            <Menu.List>
              {helpers.map(helper => (
                <Row
                  key={helper.id}
                  to={helper.to}
                  active={helper.id === activeId}
                  icon={<Icon name={helper.icon ?? 'robot'} size="small" />}
                  name={helper.name}
                  end={
                    <Span className="channel-list-about">{helper.about}</Span>
                  }
                  // The rail draws no end, so the tooltip and the name say it.
                  said={isRail ? [helper.about] : undefined}
                />
              ))}
            </Menu.List>
          </>
        )}
      </Menu>
      {clocks.length > 0 && !isRail && (
        <Block mb="0" className="channel-list-clocks">
          {clocks.map(clock => (
            <span key={clock.name}>
              {clock.name} <Strong>{clock.time}</Strong>
            </span>
          ))}
        </Block>
      )}
    </Flex>
  );
}

function savedWidth(key: string | undefined) {
  if (!key) return undefined;
  try {
    const width = Number(localStorage.getItem(key));
    return width > 0 && Number.isFinite(width) ? width : undefined;
  } catch {
    // Blocked storage: the column starts at its own width.
    return undefined;
  }
}

/**
 * An `AppFrame.Nav` set up for the list: it drags between 13 and 24 rems,
 * folds to the rail, and keeps the width a visitor picked under
 * `storageKey`, for their next visit. An AppFrame lays out its direct
 * children, and this takes no `id`, so the frame's own names the column.
 */
export function ChannelNav({
  storageKey,
  defaultWidth = '16.5rem',
  children,
  ...props
}: Omit<AppFrameNavProps, 'width'> & { storageKey?: string }) {
  const [saved] = useState(() => savedWidth(storageKey));
  const [width, setWidth] = useState<number | string>(saved ?? defaultWidth);
  const frame = useAppFrame();
  return (
    <AppFrame.Nav
      rail
      resizable
      minWidth="13rem"
      maxWidth="24rem"
      defaultWidth={defaultWidth}
      {...props}
      // The drawer on a phone keeps its own width.
      width={frame?.isDrawer ? undefined : width}
      onWidthChange={next => {
        setWidth(next);
        props.onWidthChange?.(next);
        if (!storageKey) return;
        try {
          localStorage.setItem(storageKey, String(next));
        } catch {
          // Blocked storage keeps the width for this visit only.
        }
      }}
    >
      {children}
    </AppFrame.Nav>
  );
}
