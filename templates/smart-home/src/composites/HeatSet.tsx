import { Buttons, Icon, IconButton } from '@allxsmith/bestax-bulma';
import { useDegrees, useSettings } from '../data/settings';
import { byCasey, ofType, roomOf, useHome } from '../home';

/** What a room's heat is set to, with a press to lower it and one to raise it. */
export function HeatSet({ roomId }: { roomId: string }) {
  const { home, run } = useHome();
  const degrees = useDegrees();
  const {
    settings: { unit },
  } = useSettings();
  const heat = ofType(home, 'climate', roomId)[0];
  if (heat?.target === undefined) return null;
  const target = heat.target;
  const name = roomOf(home, roomId)?.name ?? '';
  // A press is a whole degree of the unit picked, and the house is told °F.
  const turn = (by: number) => {
    const asked =
      unit === 'f'
        ? target + by
        : Math.round(((Math.round(((target - 32) * 5) / 9) + by) * 9) / 5 + 32);
    const next = Math.min(80, Math.max(50, asked));
    void run(
      [{ deviceId: heat.id, set: { target: next } }],
      byCasey('heat', `${name} set to ${next}°`),
      { isQuiet: true }
    );
  };
  return (
    <div className="heat-set">
      <span className="quiet" aria-live="polite">
        Set to {degrees(target)}
      </span>
      <Buttons mb="0">
        <IconButton
          icon={<Icon name="minus" />}
          aria-label={`Lower ${name}’s heat`}
          disabled={target <= 50}
          onClick={() => turn(-1)}
        />
        <IconButton
          icon={<Icon name="plus" />}
          aria-label={`Raise ${name}’s heat`}
          disabled={target >= 80}
          onClick={() => turn(1)}
        />
      </Buttons>
    </div>
  );
}
