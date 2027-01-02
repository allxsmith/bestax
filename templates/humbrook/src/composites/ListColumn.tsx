import { useLocation, useMatch } from 'react-router';
import { ChannelList } from '../blocks/channel-list';
import { HumbrookMark } from '../blocks/humbrook-mark';
import { clockTime } from '../blocks/message-feed';
import {
  timeIn,
  useCalls,
  useTeam,
  useTeamTime,
  useTeamView,
} from '../blocks/scripted-team';
import { directId, directWith } from '../data/direct';
import { PAGES } from '../data/pages';
import { QUIET } from '../data/script';
import { addressOf, useHumbrook } from './humbrook';
import { useUnread } from './useConversations';
import { useWaiting } from './useTeamData';

/** The pages a phone's tabs lead to, which its list leaves out. */
const TABS = ['needs-you', 'agenda', 'you'];

/** The team's list: Find, the pages, the channels, the people, and the two clocks. */
export function ListColumn({ hasPlaces = true }: { hasPlaces?: boolean }) {
  const { script, me } = useTeam();
  const { channels, people } = useTeamView();
  const calls = useCalls();
  const time = useTeamTime();
  const unread = useUnread();
  const { find, openForm, canInvite, picture } = useHumbrook();
  const channel = useMatch('/app/c/:id/*')?.params.id;
  const person = useMatch('/app/d/:id/*')?.params.id;
  const { pathname } = useLocation();
  const page = PAGES.find(
    ({ to }) => to === pathname || pathname.startsWith(`${to}/`)
  )?.id;
  const waiting = useWaiting();
  const clocks = script.places.map(({ name, timeZone }) => ({
    name,
    time: timeIn(time, timeZone),
  }));

  return (
    <ChannelList
      team={{
        name: script.name,
        // A phone's button stands where the clocks would, so they go up here.
        detail: hasPlaces
          ? 'Humbrook'
          : clocks.map(({ name, time }) => `${name} ${time}`).join(', '),
        mark: <HumbrookMark isTile size={34} />,
      }}
      places={PAGES.filter(({ id }) => hasPlaces || !TABS.includes(id)).map(
        ({ id, name, icon, to }) => ({
          id,
          name,
          icon,
          to,
          count: id === 'needs-you' ? waiting : undefined,
        })
      )}
      channels={channels
        .filter(({ id }) => !directWith(id))
        .map(({ id, name, icon }) => {
          const isQuiet = QUIET.includes(id);
          const { count = 0, mentions } = unread.get(id) ?? {};
          const call = calls.findLast(one => one.isLive && one.channel === id);
          return {
            id,
            name,
            icon,
            to: addressOf(id),
            isUnread: count > 0 && !isQuiet,
            mentions,
            isQuiet,
            live: call && {
              title: call.title ?? 'Private call',
              time: clockTime(call.seconds),
            },
          };
        })}
      people={people
        .filter(({ id, isGuest }) => id !== me && !isGuest)
        .map(({ id, name, state, now }) => ({
          id,
          name,
          state,
          now,
          to: addressOf(directId(id)),
          unread: unread.get(directId(id))?.count,
          picture: picture(id),
        }))}
      activeId={channel ?? person ?? page ?? null}
      clocks={hasPlaces ? clocks : []}
      onFind={find}
      onAddChannel={() => openForm('channel')}
      onAddPerson={canInvite ? () => openForm('invite') : undefined}
    />
  );
}
