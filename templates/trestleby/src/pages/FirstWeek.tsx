import { useParams } from 'react-router';
import { Button, Checkbox, Icon } from '@allxsmith/bestax-bulma';
import {
  dayName,
  firstName,
  hasStarted,
  holdingUp,
  listed,
  ME,
  named,
  office as desk,
  onDay,
  owned,
  partsOf,
  personOf,
  useOffice,
  whoDoes,
  Word,
} from '../bakehouse';
import { Face } from '../composites/Face';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { NotFound } from './NotFound';

export function FirstWeek() {
  const { person = '' } = useParams();
  const office = useOffice();
  const one = personOf(office, person);
  if (!one || hasStarted(one)) return <NotFound />;
  const parts = partsOf(one);
  const all = parts.flatMap(({ tasks }) => tasks);
  const isDone = (key: string) => office.ticked.includes(key);
  const done = all.filter(({ key }) => isDone(key)).length;
  const left = parts[0]!.tasks.filter(({ key }) => !isDone(key));
  const holding = holdingUp(office, one);
  const whose = holding.map(who =>
    who === ME ? 'yours' : owned(named(office, who))
  );
  const wasNudged = (who: string) => office.nudged.includes(`${one.id}/${who}`);
  /** Whoever it's waiting for, and the first who hasn't had a nudge. */
  const others = holding.filter(who => who !== ME);
  const slow = others.find(who => !wasNudged(who)) ?? others[0];
  const isNudged = slow !== undefined && wasNudged(slow);
  return (
    <>
      <PageHead
        back={{ to: '/people', name: 'Everyone' }}
        title={`${firstName(one.name)} starts ${onDay(one.joined)}`}
        text={`${done} of ${all.length} things are done. ${
          left.length
            ? `${Word(left.length)} ${left.length === 1 ? 'is' : 'are'} left before ${dayName(one.joined)}, and ${left.length === 1 ? `it’s ${whose[0]}` : `they’re ${listed(whose)}`}.`
            : `Everything before ${dayName(one.joined)} is ready.`
        }`}
        face={<Face name={one.name} size="large" look="soft" />}
      >
        {slow && (
          <Button
            // Not `disabled`, which would take the focus from it.
            aria-disabled={isNudged || undefined}
            onClick={() => {
              if (isNudged) return;
              desk.nudge(`${one.id}/${slow}`);
              say(`${named(office, slow)} has a nudge.`);
            }}
          >
            <Icon name="envelope" variant="regular" />
            <span>
              {isNudged
                ? `${named(office, slow)} has been nudged`
                : `Nudge ${named(office, slow)}`}
            </span>
          </Button>
        )}
      </PageHead>
      <div className="site-row page is-weeks">
        {parts.map(({ title, tasks }) => (
          <Sheet key={title} title={title} className="tasks">
            <ul>
              {tasks.map(task => (
                <li key={task.id} className={isDone(task.key) ? 'is-done' : ''}>
                  <Checkbox
                    checked={isDone(task.key)}
                    onChange={event =>
                      desk.tick(task.key, event.target.checked)
                    }
                  >
                    <strong>{task.name}</strong>
                    <span className="is-quiet">{whoDoes(office, task)}</span>
                  </Checkbox>
                </li>
              ))}
            </ul>
          </Sheet>
        ))}
      </div>
    </>
  );
}
