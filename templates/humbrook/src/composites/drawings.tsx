// What Humbrook draws for itself: the team beside the sign-in, the
// frame Greer sent a picture of, and the two labels Perrin shares in the call.
// A picture someone sent looks the same in light and in dark.
import { useId, type ReactNode } from 'react';
import { TeamFace, type TeamFaceKind } from '../scenes/team-face';
import { TeamRoom, type TeamRoomKind } from '../scenes/team-room';

const ROOMS: TeamRoomKind[] = [
  'workbench',
  'kitchen',
  'train',
  'shed',
  'studio',
  'meeting',
];

/** Six of the team, each where they work. */
export function TeamAtWork() {
  return (
    <div className="team-at-work">
      {ROOMS.map(kind => (
        <div key={kind}>
          <TeamRoom kind={kind} palette="day" />
        </div>
      ))}
    </div>
  );
}

export const FACES: Record<string, TeamFaceKind> = {
  casey: 'bob',
  greer: 'goggles',
  edda: 'headphones',
  mabry: 'buns',
  perrin: 'curls',
  yusra: 'headscarf',
  ludo: 'beanie',
  joss: 'cap',
};

/** Someone's drawn picture. Their name is always beside it. */
export function faceOf(id: string): ReactNode {
  const kind = FACES[id];
  return kind && <TeamFace kind={kind} label="" className="face" />;
}

/** Jot's mark: a line being written. Its name is always beside it. */
export const JotMark = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M4 18C8 18 7 11 11 11S14 18 20 15" />
    <circle cx="17" cy="6.5" r="2" fill="currentColor" stroke="none" />
  </svg>
);

export function FrameDrawing({ alt }: { alt: string }) {
  const wheel = (x: number) => (
    <g fill="none">
      <circle cx={x} cy="190" r="50" stroke="#38464d" strokeWidth="9" />
      <circle cx={x} cy="190" r="41" stroke="#b7c0bf" strokeWidth="3" />
      <path
        d={`M${x} 149v82M${x - 41} 190h82M${x - 29} 161l58 58M${x + 29} 161l-58 58`}
        stroke="#b7c0bf"
        strokeWidth="2"
      />
      <circle cx={x} cy="190" r="6" fill="#38464d" />
    </g>
  );
  return (
    <svg viewBox="0 0 520 280" role="img" aria-label={alt}>
      <rect width="520" height="280" fill="#e9dcc3" />
      <path
        d="M0 60h520M0 120h520M0 180h520"
        stroke="#dfcfb1"
        strokeWidth="3"
      />
      <rect y="238" width="520" height="42" fill="#c9a87e" />
      <path
        d="M262 160V244M230 250h64"
        stroke="#c0614a"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {wheel(126)}
      {wheel(410)}
      <path
        d="M126 190H262L238 104M238 118H362L262 190M126 190L160 118H238M160 118H56V140M372 96L382 128Q392 160 410 190M366 78L374 104"
        fill="none"
        stroke="#8f9a9c"
        strokeWidth="10"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M366 78l-6-10h-24M212 96h46M50 112h120"
        fill="none"
        stroke="#38464d"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="262"
        cy="190"
        r="15"
        fill="#e9dcc3"
        stroke="#38464d"
        strokeWidth="6"
      />
    </svg>
  );
}

export function LabelsDrawing() {
  const titleId = useId();
  const label = (x: number, words: ReactNode) => (
    <g transform={`translate(${x} 12)`} fill="#1d2b2e">
      <rect width="150" height="84" rx="5" fill="#fffdf6" />
      <path d="M0 20V5a5 5 0 0 1 5-5h140a5 5 0 0 1 5 5v15z" fill="#1c7f78" />
      <text x="9" y="14.5" fontSize="10" fontWeight="700" fill="#fffdf6">
        Marrowby Haywain
      </text>
      {words}
    </g>
  );
  return (
    <svg viewBox="0 0 348 108" role="img" aria-labelledby={titleId}>
      <title id={titleId}>
        Two box labels side by side. The right one has larger type for the
        weight, and its frame number runs up the edge.
      </title>
      <rect width="348" height="108" fill="#e4d9c4" />
      {label(
        16,
        <>
          <text x="9" y="37" fontSize="8.5" fontWeight="700">
            Carries 400 lb
          </text>
          <text x="9" y="50" fontSize="7">
            HW 0142
          </text>
          <path d="M9 60h70M9 70h84" stroke="#b9c1bf" strokeWidth="3" />
        </>
      )}
      {label(
        182,
        <>
          <text x="26" y="46" fontSize="14" fontWeight="700">
            Carries 400 lb
          </text>
          <text fontSize="7" transform="translate(15 74) rotate(-90)">
            HW 0142
          </text>
          <path d="M26 60h76" stroke="#b9c1bf" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}
