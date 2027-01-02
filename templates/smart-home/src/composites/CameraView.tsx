import { HomeCameras, type HomeCamera } from '../scenes/home-cameras';
import type { Happening, Home } from '../hub';
import { clock, hourOf, isOn, isOpen } from '../home';

export const CAMERAS: Record<HomeCamera, string> = {
  porch: 'Porch',
  drive: 'Drive',
  garden: 'Garden',
};
export const KINDS = Object.keys(CAMERAS) as HomeCamera[];
export const CAMERA_OPTIONS = KINDS.map(value => ({
  value,
  label: CAMERAS[value],
}));

const isDay = (hour: number) => hour > 7.2 && hour < 17.7;

/** What a camera sees of a house, by day or in the evening. */
export const CameraView = ({
  home,
  kind,
  label,
}: {
  home: Home;
  kind: HomeCamera;
  label?: string;
}) => (
  <HomeCameras
    kind={kind}
    label={label}
    fit="cover"
    palette={isDay(hourOf(home.at)) ? 'day' : undefined}
    hasParcel={isOn(home, 'parcel')}
    isGarageOpen={isOpen(home, 'garage')}
    hasCar={isOn(home, 'car')}
  />
);

/** The happenings each camera could see, by the devices in front of it. */
const SEES: Record<HomeCamera, readonly string[]> = {
  porch: ['front-door', 'parcel'],
  drive: ['garage-door', 'car'],
  garden: ['garden-tap'],
};

export const seenBy = (today: readonly Happening[], kind: HomeCamera) =>
  today.filter(
    one =>
      one.title &&
      one.changes.some(({ deviceId }) => SEES[kind].includes(deviceId))
  );

/** "Quiet since 3:35 PM", the last time anything moved in front of it. */
export function quietLine(today: readonly Happening[], kind: HomeCamera) {
  const [last] = seenBy(today, kind);
  return last ? `Quiet since ${clock(last.at)}` : 'Quiet all day';
}
