/**
 * A team that feels present with no server behind it: teammates who type, post
 * and react from a script, answers that suit the channel a visitor writes in,
 * a call written in advance, a switch that stops all of it, and a visit that
 * two windows of one browser share.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  Button,
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  usePrefersReducedMotion,
  type ButtonProps,
  type ParagraphProps,
} from '@allxsmith/bestax-bulma';
import type { Team } from './team';
import type { CallNow, TeamCall, TeamView } from './types';

export { callAt, type CallOptions } from './call';
export {
  browserClock,
  handClock,
  type HandClock,
  type TeamClock,
} from './clock';
export { marrowby } from './marrowby';
export { push, putIn, speakingTime } from './speech';
export {
  createTeam,
  type SavedVisit,
  type Team,
  type TeamOptions,
} from './team';
export type * from './types';

const TeamContext = createContext<Team | null>(null);

/**
 * Runs a visit for the pages inside it, from the moment it's shown. Make the
 * team once, outside any component, with `createTeam`.
 */
export function TeamProvider({
  team,
  children,
}: {
  team: Team;
  children: ReactNode;
}) {
  useEffect(() => team.start(), [team]);
  return <TeamContext value={team}>{children}</TeamContext>;
}

/** The team: its script, whose window this is, and what a visitor can do. */
export function useTeam(): Team {
  const team = useContext(TeamContext);
  if (!team) throw new Error('useTeam needs a TeamProvider around it');
  return team;
}

/** The messages, who is typing, and the people. Renders again as one changes. */
export function useTeamView(): TeamView {
  const { subscribe, getView } = useTeam();
  return useSyncExternalStore(subscribe, getView, getView);
}

/**
 * The call as it stands. It renders again several times a second while the call
 * is live, so read it in the parts that show the call. Under reduced motion
 * each line comes whole, at one loudness.
 */
export function useCall(): CallNow {
  const { subscribe, getCall } = useTeam();
  const isStill = usePrefersReducedMotion();
  const read = useCallback(() => getCall(isStill), [getCall, isStill]);
  return useSyncExternalStore(subscribe, read, read);
}

/**
 * Every call that has opened, oldest first, as this window's person may see
 * them: one they can't read has no title and no lines. Like `useCall`, it
 * renders several times a second while one is live.
 */
export function useCalls(): TeamCall[] {
  const { subscribe, getCalls } = useTeam();
  const isStill = usePrefersReducedMotion();
  const read = useCallback(() => getCalls(isStill), [getCalls, isStill]);
  return useSyncExternalStore(subscribe, read, read);
}

/** The time in the visit, which moves a second at a time. */
export function useTeamTime(): number {
  const { subscribe, getTime } = useTeam();
  return useSyncExternalStore(subscribe, getTime, getTime);
}

/** A moment as a clock on the wall of a place shows it, "1:17 PM". */
export function timeIn(
  at: number,
  timeZone: string,
  { withSeconds = false }: { withSeconds?: boolean } = {}
): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    second: withSeconds ? '2-digit' : undefined,
  }).format(at);
}

/** The time zone of whoever's window this is, or of the team's first place for a guest. */
export function useMyTimeZone(): string {
  const { me, script } = useTeam();
  const mine = script.people.find(({ id }) => id === me)?.place;
  const place = script.places.find(({ id }) => id === mine) ?? script.places[0];
  return place.timeZone;
}

const PAUSED_HELP = 'You can still post. Answers come after you press Play.';

const sayIt = ({ text }: { text: string }) => text;

export type PauseTeamProps = Omit<ButtonProps, 'children' | 'onClick'>;

/**
 * The switch that stops everything the team does on its own, and starts it
 * again. Content that moves by itself needs a way to stop it (WCAG 2.2.2), so
 * keep one wherever the team shows. Its status region says each change, in
 * every window of the visit.
 */
export function PauseTeam({ size = 'small', ...props }: PauseTeamProps) {
  const { pause, play, getTime } = useTeam();
  const { isPaused } = useTeamView();
  const timeZone = useMyTimeZone();
  const [last, setLast] = useState({ isPaused, id: 0, text: '' });
  if (last.isPaused !== isPaused) {
    const time = timeIn(getTime(), timeZone, { withSeconds: true });
    setLast({
      isPaused,
      id: last.id + 1,
      text: isPaused
        ? `The team is paused at ${time}. ${PAUSED_HELP}`
        : 'The team is playing again.',
    });
  }
  return (
    <>
      <Button {...props} size={size} onClick={isPaused ? play : pause}>
        <Icon name={isPaused ? 'play' : 'pause'} />
        <Span>{isPaused ? 'Play the team' : 'Pause the team'}</Span>
      </Button>
      <StatusRegion
        items={last.id ? [{ id: String(last.id), text: last.text }] : []}
        describe={sayIt}
      />
    </>
  );
}

/** A line that shows while the team is paused, and says when it stopped. */
export function PausedNotice(props: Omit<ParagraphProps, 'children'>) {
  const { isPaused } = useTeamView();
  const time = useTeamTime();
  const timeZone = useMyTimeZone();
  if (!isPaused) return null;
  return (
    <Paragraph textSize="7" {...props}>
      <Icon name="pause" size="small" mr="2" />
      Paused at <Strong>{timeIn(time, timeZone, { withSeconds: true })}</Strong>
      . {PAUSED_HELP}
    </Paragraph>
  );
}
