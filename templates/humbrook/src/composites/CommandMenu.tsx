import { useLocation, useNavigate, useSubmit } from 'react-router';
import { Command, Icon, type CommandAction } from '@allxsmith/bestax-bulma';
import { setMode, useColorMode } from '../blocks/color-scheme';
import {
  timeIn,
  useMyTimeZone,
  useTeam,
  useTeamView,
} from '../blocks/scripted-team';
import { directId, directWith } from '../data/direct';
import { TEAMMATES } from '../data/script';
import { dayName } from './days';
import { addressOf, useHumbrook } from './humbrook';
import { useAbout } from './useConversations';
import { useWidth } from './useWidth';

/** How many messages a search shows, the newest. */
const MOST = 8;

/** A message's words without their markdown, for one line of the menu. */
const plain = (text: string) =>
  text
    .replace(/^\s*(?:[-*>]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** The words around what was searched for. */
function around(text: string, query: string) {
  const at = text.toLowerCase().indexOf(query);
  const from = at > 32 ? text.lastIndexOf(' ', at - 16) + 1 : 0;
  return `${from ? '…' : ''}${text.slice(from)}`;
}

/** The menu that goes anywhere and does anything, from Find or Ctrl or Cmd with K. */
export function CommandMenu({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const navigate = useNavigate();
  const submit = useSubmit();
  const { pathname, search: params } = useLocation();
  const width = useWidth();
  const { pause, play } = useTeam();
  const { isPaused, channels, messages, people } = useTeamView();
  const { person, picture, setIsPickingDay, knockOn, openForm, canInvite } =
    useHumbrook();
  const { scheme } = useColorMode();
  const about = useAbout();
  const timeZone = useMyTimeZone();
  // Where the calendar shows: over a conversation, and anywhere but on a wide
  // window the replies or the people cover that.
  const isTalking =
    /^\/app\/[cd]\//.test(pathname) &&
    (width === 'wide' ||
      (pathname.split('/').length === 4 && !params.includes('people=')));
  const nextScheme = scheme === 'dark' ? 'light' : 'dark';

  const actions: CommandAction[] = [
    ...channels
      .filter(({ id }) => !directWith(id))
      .map(({ id, name, icon, about }) => ({
        id: addressOf(id),
        label: name,
        description: about,
        group: 'Channels',
        icon: <Icon name={icon} size="small" />,
      })),
    ...TEAMMATES.map(({ id, name }) => ({
      id: addressOf(directId(id)),
      label: name,
      description: about(id),
      group: 'People',
      icon: <span className="command-face">{picture(id)}</span>,
    })),
    {
      id: 'make-channel',
      label: 'Make a channel',
      keywords: ['new', 'add', 'create'],
      group: 'Do',
      icon: <Icon name="hashtag" size="small" />,
      // The menu hands the focus back as it closes, then the form takes it.
      onSelect: () => setTimeout(() => openForm('channel')),
    },
    ...(canInvite
      ? [
          {
            id: 'invite',
            label: 'Invite people',
            keywords: ['new', 'add', 'member', 'email'],
            group: 'Do',
            icon: <Icon name="user-plus" size="small" />,
            onSelect: () => setTimeout(() => openForm('invite')),
          },
        ]
      : []),
    {
      id: 'pause',
      label: isPaused ? 'Play the team' : 'Pause the team',
      group: 'Do',
      icon: <Icon name={isPaused ? 'play' : 'pause'} size="small" />,
      onSelect: isPaused ? play : pause,
    },
    {
      id: 'call',
      label: 'Knock on someone’s door',
      keywords: ['call', 'talk', 'ring'],
      group: 'Do',
      icon: <Icon name="phone" size="small" />,
      // The menu hands the focus back as it closes, then the form takes it.
      onSelect: () => setTimeout(() => knockOn()),
    },
    ...(isTalking
      ? [
          {
            id: 'day',
            label: 'Jump to a day',
            group: 'Do',
            icon: <Icon name="calendar-day" size="small" />,
            // The menu hands the focus back as it closes, then this takes it.
            onSelect: () => setTimeout(() => setIsPickingDay(true)),
          },
        ]
      : []),
    {
      id: 'scheme',
      label: `Switch to ${nextScheme} mode`,
      keywords: ['theme', 'color'],
      group: 'Do',
      icon: <Icon name={nextScheme === 'dark' ? 'moon' : 'sun'} size="small" />,
      onSelect: () => setMode(nextScheme),
    },
    {
      id: '/app/you',
      label: 'You',
      keywords: ['settings', 'account', 'profile'],
      group: 'Do',
      icon: <Icon name="user" size="small" />,
    },
    {
      id: 'sign-out',
      label: 'Sign out',
      group: 'Do',
      icon: <Icon name="right-from-bracket" size="small" />,
      onSelect: () =>
        void submit(null, { method: 'post', action: '/sign-out' }),
    },
  ];

  const search = (typed: string, all: CommandAction[]): CommandAction[] => {
    const query = typed.trim().toLowerCase();
    if (!query) return all;
    const has = (text: string) => text.toLowerCase().includes(query);
    const found = all.filter(({ label, description = '', keywords = [] }) =>
      [label, description, ...keywords].some(has)
    );
    if (query.length < 2) return found;
    const known = new Set(people.map(({ id }) => id));
    const said = messages
      .map(message => ({ ...message, text: plain(message.text) }))
      .filter(({ text, who }) => has(text) && known.has(who))
      .slice(-MOST)
      .reverse()
      .map(({ id, channel, thread, who, at, text }): CommandAction => {
        const other = directWith(channel);
        const place = other
          ? `your messages with ${person(other)?.first ?? 'someone'}`
          : channels.find(one => one.id === channel)?.name;
        return {
          id: `${addressOf(channel)}${thread ? `/${thread}` : ''}?message=${encodeURIComponent(id)}`,
          label: around(text, query),
          description: `${person(who)?.first ?? 'Someone'} in ${place}, ${dayName(at, timeZone)} at ${timeIn(at, timeZone)}`,
          group: 'Messages',
          icon: <Icon name="comment" size="small" />,
        };
      });
    const isDoing = ({ group }: CommandAction) => group === 'Do';
    return [
      ...found.filter(action => !isDoing(action)),
      ...said,
      ...found.filter(isDoing),
    ];
  };

  return (
    <Command.Dialog
      className="command-menu"
      label="Find or do something"
      placeholder="Find a channel, a person or a message"
      shortcut="mod+k"
      portal
      open={isOpen}
      onOpenChange={onOpenChange}
      actions={actions}
      filter={search}
      empty="Nothing by that name, and nobody has said it."
      onSelect={id => {
        if (id.startsWith('/')) void navigate(id);
      }}
    />
  );
}
