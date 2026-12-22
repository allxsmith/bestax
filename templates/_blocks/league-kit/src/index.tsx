/**
 * The league kit: the pieces every league block is built with, and nothing a
 * visitor sees on its own. A team as the blocks take it (`LeagueTeam`), its
 * mark (`TeamMark`), its mark beside its name (`TeamName`), its last results
 * as chips (`FormChips`), and the look a league sets once for all of them
 * (`LeagueProvider`).
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Avatar, Span, Strong, Tag } from '@allxsmith/bestax-bulma';
import './league-kit.css';

/** A color a team's mark takes: one of Bulma's, or its soft shade. */
export type TeamTone =
  | 'primary'
  | 'link'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'dark'
  | 'primary-soft'
  | 'link-soft'
  | 'info-soft'
  | 'success-soft'
  | 'warning-soft'
  | 'danger-soft';

/** A team, as every league block takes it. */
export interface LeagueTeam {
  id: string;
  name: string;
  /** Two or three letters for its mark, such as "BD". */
  short: string;
  /** Its mark's color. */
  tone: TeamTone;
  /** A line under its name where a block has room, such as its players. */
  detail?: ReactNode;
}

/**
 * A mark's shape. A patch is a soft square with a stitched edge, and a disc a
 * circle with a ring round it.
 */
export type MarkShape = 'patch' | 'disc';

export interface LeagueLook {
  /** The shape of every team's mark. */
  shape: MarkShape;
  /** A team's name as it's shown, to make it a link with a router's `Link`. */
  renderTeam: (team: LeagueTeam, name: ReactNode) => ReactNode;
}

const DEFAULT_LOOK: LeagueLook = {
  shape: 'patch',
  renderTeam: (_team, name) => name,
};

const LeagueContext = createContext<LeagueLook>(DEFAULT_LOOK);

/** The look the league blocks inside it take: the marks' shape, and how a team's name links. */
export function LeagueProvider({
  shape = DEFAULT_LOOK.shape,
  renderTeam = DEFAULT_LOOK.renderTeam,
  children,
}: Partial<LeagueLook> & { children: ReactNode }) {
  const look = useMemo(() => ({ shape, renderTeam }), [shape, renderTeam]);
  return (
    <LeagueContext.Provider value={look}>{children}</LeagueContext.Provider>
  );
}

/** The look a league block draws with: the nearest `LeagueProvider`'s, or a patch and plain names. */
export function useLeague(): LeagueLook {
  return useContext(LeagueContext);
}

const MARK_SIZES = { small: 28, normal: 40, large: 64, huge: 96 } as const;

export type MarkSize = keyof typeof MARK_SIZES;

/**
 * What a tone gives the Avatar. One of Bulma's colors is the Avatar's own
 * `color`. A soft one takes the color's soft background from a helper prop
 * and its on-scheme shade for the letters from a style, since an Avatar has
 * no prop for its text's color. `dark` is the page's strong text color, so
 * it turns light on a dark page where the Avatar's own dark would sink in.
 */
const toneProps = (tone: TeamTone) => {
  if (tone === 'dark') {
    return {
      style: {
        backgroundColor: 'var(--bulma-text-strong)',
        color: 'var(--bulma-scheme-main)',
      },
    };
  }
  if (!tone.endsWith('-soft')) {
    return { color: tone as Exclude<TeamTone, 'dark' | `${string}-soft`> };
  }
  const color = tone.slice(0, -'-soft'.length) as
    'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  return {
    backgroundColor: color,
    backgroundColorShade: 'soft',
    style: {
      color: `hsl(var(--bulma-${color}-h), var(--bulma-${color}-s), var(--bulma-${color}-on-scheme-l))`,
    },
  } as const;
};

/**
 * A team's letters on its color. It's a picture of the name beside it, so a
 * screen reader skips it: put the team's name next to it, as `TeamName` does.
 */
export function TeamMark({
  team,
  size = 'normal',
  shape,
  isFaded = false,
}: {
  team: Pick<LeagueTeam, 'short' | 'tone'>;
  size?: MarkSize;
  /** Left out, the league's. */
  shape?: MarkShape;
  /** Draws it faint, for a team that is out. */
  isFaded?: boolean;
}) {
  const look = useLeague();
  const drawn = shape ?? look.shape;
  // The stitching needs room, so the smallest patch goes without.
  const stitched = drawn === 'patch' && size !== 'small';
  const { style, ...tone } = toneProps(team.tone);
  return (
    <Avatar
      initials={team.short}
      size={MARK_SIZES[size]}
      shape={drawn === 'disc' ? 'circle' : 'rounded'}
      className={`league-mark is-${drawn}${stitched ? ' is-stitched' : ''}`}
      style={isFaded ? { ...style, opacity: 0.5 } : style}
      aria-hidden
      {...tone}
    />
  );
}

/** A team's mark beside its name, which links the way the league says, over an optional line. */
export function TeamName({
  team,
  size = 'small',
  sub,
  isStrong = true,
  isMuted = false,
  isClipped = false,
}: {
  team: LeagueTeam;
  size?: MarkSize;
  /** A line under the name. */
  sub?: ReactNode;
  /** The name in semibold. */
  isStrong?: boolean;
  /** The name in grey, for a team that lost. */
  isMuted?: boolean;
  /**
   * Keeps the name and its line to one line each, cut short with an ellipsis
   * where the room runs out, for a table's cell or a narrow column.
   */
  isClipped?: boolean;
}) {
  const { renderTeam } = useLeague();
  const name = renderTeam(team, team.name);
  return (
    <Span
      display="inline-flex"
      alignItems="center"
      gap="2"
      className={isClipped ? 'league-name is-clipped' : 'league-name'}
    >
      <TeamMark team={team} size={size} />
      <Span className="league-name-words">
        {isStrong && !isMuted ? (
          <Strong display="block">{name}</Strong>
        ) : (
          <Span display="block" textColor={isMuted ? 'grey' : undefined}>
            {name}
          </Span>
        )}
        {sub && (
          <Span display="block" textSize="7" textColor="grey">
            {sub}
          </Span>
        )}
      </Span>
    </Span>
  );
}

/** A result: a win, a loss or a tie. */
export type FormResult = 'W' | 'L' | 'T';

const RESULT_WORDS: Record<FormResult, string> = {
  W: 'won',
  L: 'lost',
  T: 'tied',
};

/**
 * A team's last results as small chips, oldest first: a win filled in
 * success, a loss on danger's soft shade, a tie plain. A screen reader hears
 * them as one line, "Last 5: won, lost, won, won, won". With no results there
 * is nothing to draw or to hear.
 */
export function FormChips({
  form,
  label,
}: {
  /** The results, oldest first, as letters ("WLWWW") or a list. */
  form: string | FormResult[];
  /** What the line opens with. Left out, "Last" and the count. */
  label?: string;
}) {
  const results = [...form].filter(
    (letter): letter is FormResult => letter in RESULT_WORDS
  );
  if (results.length === 0) return null;
  const words = results.map(result => RESULT_WORDS[result]).join(', ');
  return (
    <Span
      display="inline-flex"
      gap="1"
      role="img"
      aria-label={`${label ?? `Last ${results.length}`}: ${words}`}
    >
      {results.map((result, k) => (
        <Tag
          key={k}
          className="league-chip"
          color={result === 'W' ? 'success' : undefined}
          backgroundColor={result === 'L' ? 'danger' : undefined}
          backgroundColorShade={result === 'L' ? 'soft' : undefined}
          textWeight="bold"
          aria-hidden
        >
          {result === 'L' ? (
            <Span textColor="danger" colorShade="on-scheme">
              {result}
            </Span>
          ) : (
            result
          )}
        </Tag>
      ))}
    </Span>
  );
}
