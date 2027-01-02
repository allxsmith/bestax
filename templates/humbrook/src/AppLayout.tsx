import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { Outlet, useLocation, useMatch } from 'react-router';
import {
  AppFrame,
  Icon,
  IconButton,
  useAppFrame,
} from '@allxsmith/bestax-bulma';
import { useSession, type User } from './blocks/auth-kit';
import { ChannelNav } from './blocks/channel-list';
import { TeamProvider, createTeam, useTeam } from './blocks/scripted-team';
import { ChannelForm } from './composites/ChannelForm';
import { CommandMenu } from './composites/CommandMenu';
import { InviteForm } from './composites/InviteForm';
import { Doorway } from './composites/Doorway';
import { KnockForm } from './composites/KnockForm';
import { ListColumn } from './composites/ListColumn';
import { faceOf } from './composites/drawings';
import { HumbrookContext, type Humbrook } from './composites/humbrook';
import { useAbout } from './composites/useConversations';
import { useWidth } from './composites/useWidth';
import {
  openKeep,
  saveSeen,
  savedSeen,
  type Reads,
  type Seen,
} from './data/keep';
import { DEALERS } from './data/dealers';
import { forgetRatings } from './data/rating';
import { ME, SEAT, scriptFor } from './data/script';

/** Folds the list to a rail of icons, and opens it out again. */
function FoldButton() {
  const frame = useAppFrame();
  if (!frame) return null;
  const { navCollapsed: isFolded, setNavCollapsed } = frame;
  return (
    <IconButton
      className={`fold-list${isFolded ? ' is-folded' : ''}`}
      size="small"
      color="ghost"
      icon={<Icon name={isFolded ? 'angles-right' : 'angles-left'} />}
      aria-label={isFolded ? 'Open the list' : 'Fold the list'}
      onClick={() => setNavCollapsed(!isFolded)}
    />
  );
}

function Frame({
  keep,
  user,
}: {
  keep: ReturnType<typeof openKeep>;
  user: User;
}) {
  const team = useTeam();
  const width = useWidth();
  const about = useAbout();
  const [isFinding, setIsFinding] = useState(false);
  const callId = useMatch('/app/call/:call')?.params.call;
  // One that's only planned is a page like any other.
  const isOpen = () => team.getCalls().some(({ id }) => id === callId);
  const isCalling = useSyncExternalStore(team.subscribe, isOpen, isOpen);
  const [form, setForm] = useState<'channel' | 'invite'>();
  const closeForm = () => setForm(undefined);
  // Who the form for a call opens with, while it's open.
  const [knocking, setKnocking] = useState<{ on?: string }>();
  // The visit to a page the calendar is open on, so leaving the page shuts it.
  const { key: page } = useLocation();
  const [pickingDayOn, setPickingDayOn] = useState<string>();
  const [reads, setReads] = useState<Reads>(keep.loadReads);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [seen, setSeen] = useState<Seen>(() => savedSeen(user.id));
  // The list folds itself on a tablet and beside a call, until someone says how they want it.
  const [isFolded, setIsFolded] = useState<boolean>();
  useEffect(() => keep.saveReads(reads), [keep, reads]);

  // Another window can start the day again, or have gone on while the browser
  // kept this one for Back. What was read goes with the visit it was read in.
  useEffect(() => {
    let last = team.getRestarts();
    const stop = team.subscribe(() => {
      const restarts = team.getRestarts();
      // Not what is kept, which the other window may still be clearing.
      if (restarts !== last) setReads({});
      last = restarts;
    });
    const onReturn = (event: PageTransitionEvent) => {
      if (event.persisted && keep.loadVisit()) setReads(keep.loadReads());
    };
    window.addEventListener('pageshow', onReturn);
    return () => {
      stop();
      window.removeEventListener('pageshow', onReturn);
    };
  }, [keep, team]);

  // Whoever takes Casey's seat under another name has their initials.
  const picture = useCallback(
    (id: string) =>
      id === ME &&
      team.script.people.some(
        person => person.id === ME && person.name !== SEAT
      )
        ? undefined
        : faceOf(id),
    [team]
  );
  const markRead = useCallback(
    (channel: string, at: number) =>
      setReads(now =>
        (now[channel] ?? 0) >= at ? now : { ...now, [channel]: at }
      ),
    []
  );
  const people = useMemo(
    () =>
      [
        ...team.script.people,
        ...DEALERS.filter(
          ({ id }) => !team.script.people.some(person => person.id === id)
        ),
      ].map(({ id, name, first }) => ({
        id,
        name,
        first,
        about: about(id) || 'Guest, dealer',
        picture: picture(id),
      })),
    // A team's people are the same for as long as it's there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [team, picture]
  );

  const humbrook: Humbrook = {
    people,
    person: id => team.script.people.find(person => person.id === id),
    picture,
    reads,
    markRead,
    drafts,
    setDraft: (place, text) => setDrafts(now => ({ ...now, [place]: text })),
    find: () => setIsFinding(true),
    openForm: setForm,
    canInvite: user.role !== 'member',
    knockOn: on => setKnocking({ on }),
    isPickingDay: pickingDayOn === page,
    setIsPickingDay: isOpen => setPickingDayOn(isOpen ? page : undefined),
    startAgain: () => {
      team.restart();
      setDrafts({});
      forgetRatings(user.id);
    },
    seen,
    setSeen: next => {
      setSeen(next);
      saveSeen(user.id, next);
    },
    isKept: keep.isKept,
  };

  return (
    <HumbrookContext value={humbrook}>
      <AppFrame
        breakpoint="tablet"
        navCollapsed={isFolded ?? (width === 'tablet' || isCalling)}
        onNavCollapsedChange={setIsFolded}
      >
        {/* A phone has the list as a page of its own. */}
        {width !== 'phone' && (
          <ChannelNav
            aria-label="Channels and people"
            storageKey={`humbrook:list:${user.id}`}
          >
            <FoldButton />
            <ListColumn />
          </ChannelNav>
        )}
        <AppFrame.Main>
          <Outlet />
        </AppFrame.Main>
      </AppFrame>
      <CommandMenu isOpen={isFinding} onOpenChange={setIsFinding} />
      {form === 'channel' && <ChannelForm onClose={closeForm} />}
      {form === 'invite' && <InviteForm onClose={closeForm} />}
      <Doorway />
      {knocking && (
        <KnockForm to={knocking.on} onClose={() => setKnocking(undefined)} />
      )}
    </HumbrookContext>
  );
}

/** One account's day at Marrowby Cycles, from where they left it. */
function Day({ user }: { user: User }) {
  const [keep] = useState(() => openKeep(user.id));
  const [team] = useState(() =>
    createTeam({
      script: scriptFor(user),
      me: ME,
      saved: keep.loadVisit,
      onSave: keep.saveVisit,
    })
  );
  return (
    <TeamProvider team={team}>
      <Frame keep={keep} user={user} />
    </TeamProvider>
  );
}

export function AppLayout() {
  const user = useSession()?.user;
  return user ? <Day key={user.id} user={user} /> : null;
}
