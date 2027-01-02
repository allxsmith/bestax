import { ColorSwatch } from '@allxsmith/bestax-bulma';
import type { DeviceOf } from '../hub';
import { byCasey, lampsName, ofType, useHome } from '../home';

/** The whites and colors the lamps are asked for. */
export const COLORS: Record<string, string> = {
  '#ffd9a0': 'Warm white',
  '#fff1d0': 'Soft white',
  '#dfeaff': 'Daylight',
  '#ff9f7d': 'Coral',
  '#b9a4f0': 'Lilac',
};

export const colorName = (lamp: DeviceOf<'lamp'>) =>
  COLORS[lamp.color] ?? 'A color of its own';

/** The color of a room's lamps, one press each. */
export function Colors({ roomId }: { roomId: string }) {
  const { home, run } = useHome();
  const lamps = ofType(home, 'lamp', roomId);
  const name = lampsName(home, roomId);
  return (
    <div className="colors" role="group" aria-label={`Color of the ${name}`}>
      {Object.entries(COLORS).map(([color, label]) => (
        <button
          key={color}
          type="button"
          className="color"
          aria-label={label}
          aria-pressed={lamps.every(lamp => lamp.color === color)}
          title={label}
          onClick={() =>
            void run(
              lamps.map(({ id }) => ({ deviceId: id, set: { color } })),
              byCasey('lamp', `${name} to ${label.toLowerCase()}`),
              { isQuiet: true }
            )
          }
        >
          <ColorSwatch color={color} isRounded />
        </button>
      ))}
    </div>
  );
}
