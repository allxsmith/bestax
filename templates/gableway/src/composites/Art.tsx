// The pictures of a home. A real site shows photos; here the scenes stand in,
// each painted for the page's color scheme.
import { useColorMode } from '../blocks/color-scheme';
import { HomeFront } from '../scenes/home-front';
import { HomeRoom, type HomeRoomKind } from '../scenes/home-room';
import type { Home } from '../data/homes';

export const usePalette = () =>
  useColorMode().scheme === 'dark' ? 'dusk' : 'day';

/** The front of a home, hidden from a screen reader where the words beside it say what it is. */
export function FrontArt({
  home,
  label,
}: {
  home: Pick<Home, 'look' | 'seed'>;
  label?: string;
}) {
  return (
    <div aria-hidden={label ? undefined : true}>
      <HomeFront
        kind={home.look}
        seed={home.seed}
        palette={usePalette()}
        still
        label={label ?? ''}
      />
    </div>
  );
}

export interface Photo {
  name: string;
  /** Which room, or none for the front of the home. */
  room?: HomeRoomKind;
  seed: number;
}

/** A listing's pictures: the front, then the rooms. */
export const photosOf = ({ seed }: Pick<Home, 'seed'>): Photo[] => [
  { name: 'The front', seed },
  { name: 'Living room', room: 'living', seed: seed + 1 },
  { name: 'Kitchen', room: 'kitchen', seed },
  { name: 'Main bedroom', room: 'bedroom', seed: seed + 3 },
  { name: 'Sitting room', room: 'living', seed: seed + 6 },
  { name: 'Second bedroom', room: 'bedroom', seed: seed + 8 },
];

export function PhotoArt({
  home,
  photo,
  palette,
  label = '',
  fit,
}: {
  home: Pick<Home, 'look'>;
  photo: Photo;
  palette: 'day' | 'dusk';
  label?: string;
  fit?: 'cover';
}) {
  const shared = { seed: photo.seed, palette, still: true, label, fit };
  return photo.room ? (
    <HomeRoom kind={photo.room} {...shared} />
  ) : (
    <HomeFront kind={home.look} {...shared} />
  );
}
