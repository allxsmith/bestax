// Someone in a call's tile: in the room they work in, or in front of a color.
import { memo } from 'react';
import type { Doing } from '../blocks/live-call';
import { useColorMode } from '../blocks/color-scheme';
import {
  Person,
  personMotion,
  personTone,
  roomTone,
} from '../scenes/people-kit';
import {
  SceneFrame,
  paletteFor,
  shade,
  useSceneIds,
  type SceneProps,
} from '../scenes/scene-kit';
import { TeamRoom, type TeamRoomKind } from '../scenes/team-room';
import { ME } from '../data/script';
import { FACES } from './drawings';

const ROOM: Record<string, TeamRoomKind> = {
  greer: 'workbench',
  perrin: 'kitchen',
  edda: 'train',
  ludo: 'shed',
  [ME]: 'studio',
  yusra: 'meeting',
};

/** What stands behind whoever has no room drawn. */
const PLAIN: Record<string, string> = { mabry: '#5f8f86', joss: '#8a7a9a' };

const POSE = { rest: 'rest', speak: 'lean', hand: 'hand' } as const;

/** Someone in front of a color, with two soft hills in it. */
function OnColor({
  who,
  color,
  pose,
  ...props
}: SceneProps & {
  who: string;
  color: string;
  pose: (typeof POSE)[Doing];
}) {
  const ids = useSceneIds('team-tile', props.idPrefix);
  const p = paletteFor(props, 'day');
  const wall = roomTone(p, 0.62)(color);
  return (
    <SceneFrame
      {...props}
      name="team-tile"
      width={640}
      height={400}
      motion={personMotion('team-tile')}
    >
      <rect width="640" height="400" fill={wall} />
      <path
        d="M-20 300C80 240 150 360 260 300S440 240 540 300 640 330 680 290V420H-20Z"
        fill={shade(wall, 0.14)}
      />
      <path
        d="M-20 340C80 290 160 390 280 345S470 300 560 345 640 370 680 335V420H-20Z"
        fill={shade(wall, 0.24)}
      />
      <g transform="translate(320 176)">
        <Person
          who={FACES[who] ?? 'bob'}
          tone={personTone(p)}
          ids={ids}
          scene="team-tile"
          pose={pose}
          breath={-who.length * 0.7}
        />
      </g>
    </SceneFrame>
  );
}

/**
 * It draws again only when what they're doing changes, and not each time the
 * call moves, so a phone keeps up with a screen of them.
 */
export const TeamTile = memo(function TeamTile({
  who,
  doing = 'rest',
  backdrop,
}: {
  who: string;
  doing?: Doing;
  /** A color in place of their room. */
  backdrop?: string;
}) {
  const palette = useColorMode().scheme === 'dark' ? 'night' : 'day';
  const kind = ROOM[who];
  const shared = { palette, fit: 'cover', label: '' } as const;
  return kind && !backdrop ? (
    <TeamRoom {...shared} kind={kind} pose={POSE[doing]} seed={who.length} />
  ) : (
    <OnColor
      {...shared}
      who={who}
      color={backdrop ?? PLAIN[who] ?? '#5f8f86'}
      pose={POSE[doing]}
    />
  );
});
