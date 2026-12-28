/**
 * Team face: the head of one person of a team, square, for an avatar. Eight
 * kinds, by the `kind` prop, each a person the people kit draws, with a plain
 * face and no features: they're told apart by their hair or hat, which holds
 * at 24 pixels. The edges are calm, so a round avatar can crop the corners.
 * Nothing in it moves, so pass `still` in a long list, which leaves out
 * motion rules it has no use for. The seed turns the soft light behind them.
 */
import {
  Linear,
  SceneFrame,
  between,
  kindOf,
  n,
  paletteFor,
  random,
  shade,
  useSceneIds,
  type SceneProps,
} from '../scene-kit';
import { Person, personTone, roomTone, type PersonName } from '../people-kit';

const SIZE = 172;

/** What each kind shows, its default label, in block.json's order. */
const KINDS: Record<PersonName, string> = {
  goggles: 'A person with short hair and goggles pushed up on their forehead.',
  curls: 'A person with short curly hair.',
  headphones: 'A person with long hair and headphones.',
  beanie: 'A person in a knitted hat with a bobble.',
  bob: 'A person with chin-length hair.',
  headscarf: 'A person in a headscarf.',
  buns: 'A person with two buns and a headband.',
  cap: 'A person with a ponytail and a cap.',
};

/** The wall behind each person, picked to stand off their hair and top. */
const WALL: Record<PersonName, string> = {
  goggles: '#d3dfdc',
  curls: '#dfe6d2',
  headphones: '#ecd8c8',
  beanie: '#d9e3ea',
  bob: '#e8dcc6',
  headscarf: '#e9e0d0',
  buns: '#cfe3df',
  cap: '#e4d9e4',
};

export type TeamFaceKind = PersonName;

export interface TeamFaceProps extends SceneProps {
  kind?: TeamFaceKind;
}

export function TeamFace(props: TeamFaceProps) {
  const kind = kindOf(KINDS, props.kind);
  const { seed = 1, label = KINDS[kind] } = props;
  const ids = useSceneIds('team-face', props.idPrefix);
  const p = paletteFor(props, 'day');
  const wall = roomTone(p, 0.5)(WALL[kind]);
  const from = n(between(random(seed), 0, 1));
  return (
    <SceneFrame
      {...props}
      name="team-face"
      width={SIZE}
      height={SIZE}
      label={label}
    >
      <defs>
        <Linear
          id={ids.id('wall')}
          from={[from, 0]}
          to={[n(1 - from), 1]}
          stops={[
            [0, shade(wall, 0.14)],
            [1, wall],
          ]}
        />
      </defs>
      <rect width={SIZE} height={SIZE} fill={ids.url('wall')} />
      <g transform="translate(86 92)">
        <Person who={kind} tone={personTone(p)} ids={ids} />
      </g>
    </SceneFrame>
  );
}
