import {
  Button,
  Checkbox,
  Paragraph,
  Popover,
  Switch,
} from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';
import { useRoutines } from '../data/routines';
import { useDegreeWords } from '../data/settings';
import { clock, useHome } from '../home';
import { planOf } from '../home/plan';

function SkipOne() {
  const { home } = useHome();
  const { routines, tonight, changeTonight } = useRoutines();
  const inUnit = useDegreeWords();
  // Everything the evening would hold with nothing skipped.
  const all = planOf(routines, { ...tonight, skipped: [] }, home).filter(
    one => one.routine
  );
  return (
    <Popover
      appendToBody
      position="auto"
      contentClassName="skip-card"
      trigger={<Button isFullwidth>Skip one tonight</Button>}
    >
      <Popover.Header>Tonight only</Popover.Header>
      <Popover.Body>
        {all.length ? (
          all.map(({ id, at, title }) => (
            <Checkbox
              key={id}
              checked={!tonight.skipped.includes(id)}
              onChange={event =>
                changeTonight({
                  skipped: event.target.checked
                    ? tonight.skipped.filter(one => one !== id)
                    : [...tonight.skipped, id],
                })
              }
            >
              {inUnit(title)}, {clock(at)}
            </Checkbox>
          ))
        ) : (
          <Paragraph mb="0">Nothing more is planned tonight.</Paragraph>
        )}
        <hr />
        <Switch
          checked={tonight.isUpLate}
          onChange={event => changeTonight({ isUpLate: event.target.checked })}
        >
          Up late
        </Switch>
        <Switch
          checked={tonight.hasGuests}
          onChange={event => changeTonight({ hasGuests: event.target.checked })}
        >
          Guests
        </Switch>
      </Popover.Body>
    </Popover>
  );
}

export const upNext = defineWidget({
  id: 'up-next',
  name: 'Up next',
  about: 'What the evening’s routines will do.',
  icon: 'calendar-day',
  sizes: ['tall'],
  component: function UpNext() {
    const { plan } = useHome();
    const inUnit = useDegreeWords();
    return (
      <div className="list-tile">
        {plan.length ? (
          <ol className="agenda" role="list">
            {plan.map(({ id, at, title }) => (
              <li key={id}>
                <span className="quiet">{clock(at)}</span>
                <span>{inUnit(title)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="agenda">Nothing more today.</p>
        )}
        <SkipOne />
      </div>
    );
  },
});
