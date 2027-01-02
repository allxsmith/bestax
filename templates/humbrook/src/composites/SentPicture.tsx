import { TeamRoom } from '../scenes/team-room';
import { isOwnPicture } from '../data/picture';
import { FrameDrawing } from './drawings';

const TEALS = [
  'hsl(183 48% 30%)',
  'hsl(177 62% 27%)',
  'hsl(171 50% 33%)',
  'hsl(186 42% 36%)',
  'hsl(177 75% 24%)',
  'hsl(168 44% 30%)',
  'hsl(190 46% 31%)',
];

/** Fourteen painted cards, pinned up to pick one from. */
function CardsDrawing({ alt }: { alt: string }) {
  return (
    <svg viewBox="0 0 520 220" role="img" aria-label={alt}>
      <rect width="520" height="220" fill="#e9dcc3" />
      {[0, 1].map(row =>
        TEALS.map((_, k) => (
          <g key={k} transform={`translate(${22 + k * 69} ${20 + row * 96})`}>
            <rect width="60" height="82" rx="3" fill="#fffdf6" />
            <rect
              x="5"
              y="5"
              width="50"
              height="56"
              fill={TEALS[(k * 3 + row * 4) % TEALS.length]}
              opacity={row ? 1 : 0.88}
            />
            <text x="8" y="75" fontSize="11" fontWeight="700" fill="#38464d">
              {row * TEALS.length + k + 1}
            </text>
            <circle cx="30" cy="3" r="3.5" fill="#c0614a" />
          </g>
        ))
      )}
    </svg>
  );
}

/** A picture someone sent: one of the team's, drawn, or the visitor's own. */
export function SentPicture({
  picture,
  alt,
}: {
  picture: string;
  alt: string;
}) {
  if (isOwnPicture(picture))
    return <img src={picture} alt={alt} decoding="async" />;
  if (picture === 'shed-lights')
    return <TeamRoom kind="shed" palette="night" label={alt} />;
  if (picture === 'teal-cards') return <CardsDrawing alt={alt} />;
  return <FrameDrawing alt={alt} />;
}
