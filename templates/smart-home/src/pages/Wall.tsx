import { Link } from 'react-router';
import { Button, Icon, IconButton } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/Page';
import { Moods } from '../composites/Moods';
import { Stage, stageLabel } from '../composites/Stage';
import { useMatches } from '../composites/useMatches';
import { useDegrees } from '../data/settings';
import { clock, temperatureOf, useAlerts, useHome, weekday } from '../home';

/** For a tablet by the door: the house, the time, what needs a look, four buttons. */
export function Wall() {
  useTitle('Wall tablet');
  const { home, now, run } = useHome();
  const degrees = useDegrees();
  const [alert] = useAlerts().filter(one => one.isUrgent);
  const isUpright = useMatches('(max-aspect-ratio: 1/1)');
  const isSquarish = useMatches('(max-aspect-ratio: 3/2)');
  const outside = temperatureOf(home, 'porch');
  return (
    <main className="wall" data-theme="dark">
      <Stage
        home={home}
        // The framing that gets the whole house in, whichever way the tablet hangs.
        view={isUpright ? 'tall' : isSquarish ? 'house' : 'land'}
        hasLabels
        label={stageLabel(home)}
        className="is-wall"
      />
      <div className="wall-time">
        <h1>{clock(now).replace(/ [AP]M$/, '')}</h1>
        <p>
          {weekday(now)}
          {outside !== undefined && `, ${degrees(outside)} outside`}
        </p>
      </div>
      <div className="wall-side">
        <IconButton
          as={Link}
          to="/"
          className="wall-out"
          icon={<Icon name="xmark" />}
          aria-label="Leave the wall page"
        />
        {alert && (
          <section className="wall-alert" aria-label="Needs a look">
            <p className="wall-alert-title">
              <Icon name="circle-exclamation" />
              {alert.title}
            </p>
            <p>{alert.text}</p>
            {alert.fix && (
              <Button
                className="lamp-button"
                isFullwidth
                size="medium"
                onClick={() =>
                  alert.fix && void run(alert.fix.changes, alert.fix.reason)
                }
              >
                {alert.fix.label}
              </Button>
            )}
          </section>
        )}
      </div>
      <Moods className="is-wall" />
    </main>
  );
}
