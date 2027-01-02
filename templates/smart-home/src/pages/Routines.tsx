import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Dropdown,
  Icon,
  Input,
  Modal,
  Select,
  Switch,
  TimeInput,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Page, Sheet } from '../composites/Page';
import { Sentence, Unless } from '../composites/Sentence';
import { HousePicture } from '../composites/Stage';
import { sceneRooms } from '../composites/Stage';
import { StepList } from '../composites/StepList';
import { rehearse } from '../data/rehearse';
import {
  DAYS,
  UNLESS,
  useRoutines,
  whenOf,
  type Routine,
} from '../data/routines';
import { useDegrees, useDegreeWords } from '../data/settings';
import { changesOf, STEPS, stepOf } from '../data/steps';
import { clock, count, useHome } from '../home';
import { SUNSET } from '../home/plan';
import { NotFound } from './NotFound';

const sunset = clock(SUNSET).replace(/ [AP]M$/, '');

function TryIt({
  routine,
  onAdd,
}: {
  routine: Routine;
  onAdd: (step: string) => void;
}) {
  const { home, run } = useHome();
  const degrees = useDegrees();
  const { after, places, words, missed, isChanging } = rehearse(
    home,
    routine.steps,
    degrees
  );
  const then = `If ${routine.name} ran now`;
  return (
    <Sheet
      title="Try it on the house"
      aside={
        <Button
          color="primary"
          disabled={!isChanging}
          onClick={() =>
            void run(changesOf(routine.steps, home), {
              kind: 'routine',
              title: `${routine.name} ran early`,
              because: 'Casey, trying it from Routines.',
            })
          }
        >
          Run it now
        </Button>
      }
    >
      <div className="pair">
        <figure>
          <HousePicture
            home={home}
            view="house"
            label="The house as it is now"
          />
          <figcaption>Now, {clock(home.at)}</figcaption>
        </figure>
        <figure>
          <HousePicture
            home={after}
            view="house"
            outlined={sceneRooms(places)}
            label={`The house ${then[0].toLowerCase()}${then.slice(1)}, with a line around what would change`}
          />
          <figcaption>{then}</figcaption>
        </figure>
      </div>
      <p className="try-words" role="status">
        {words ? (
          <>
            {places.length > 0 && (
              <strong>{count(places.length, 'place')} would change. </strong>
            )}
            <span className="quiet">{words}</span>
          </>
        ) : (
          <span className="quiet">
            Nothing would change. The house is that way already.
          </span>
        )}
        {missed && (
          <>
            {' '}
            <span className="quiet">{missed.words}</span>{' '}
            <Button
              color="text"
              className="text-link"
              onClick={() => onAdd(missed.step)}
            >
              Add it
            </Button>
          </>
        )}
      </p>
    </Sheet>
  );
}

function Editor({ routine }: { routine: Routine }) {
  const { change, remove, tonight, changeTonight } = useRoutines();
  const navigate = useNavigate();
  const set = (next: Partial<Routine>) => change(routine.id, next);
  const left = STEPS.filter(step => !routine.steps.includes(step.id));
  const steps = routine.steps.filter(stepOf);
  const isLate = routine.unless === 'late';
  const inUnit = useDegreeWords();
  return (
    <>
      <Sheet
        title={<span className="routine-name">{routine.name}</span>}
        aside={
          <Switch
            aria-label={`${routine.name} is on`}
            checked={routine.isOn}
            onChange={event => set({ isOn: event.target.checked })}
          />
        }
      >
        <Sentence routine={routine} onChange={set} />
        <StepList steps={steps} onChange={next => set({ steps: next })} />
        {!steps.length && (
          <p className="quiet no-steps">Nothing yet. Add what it does.</p>
        )}
        <div className="routine-foot">
          <div className="add-step">
            <Dropdown
              label={
                <>
                  <Icon name="plus" size="small" />
                  <span>Add a step</span>
                </>
              }
              menuClassName="step-menu"
              disabled={!left.length}
            >
              {left.map(({ id, icon, verb, what }) => (
                <Dropdown.Item
                  key={id}
                  onClick={() => set({ steps: [...steps, id] })}
                >
                  <Icon name={icon} className="item-icon" />
                  {inUnit(`${verb} ${what}`)}
                </Dropdown.Item>
              ))}
            </Dropdown>
          </div>
          <Unless routine={routine} onChange={set} />
        </div>
        <div className="routine-end">
          {routine.unless === 'never' ? (
            <span />
          ) : (
            <Switch
              checked={isLate ? tonight.isUpLate : tonight.hasGuests}
              onChange={event =>
                changeTonight(
                  isLate
                    ? { isUpLate: event.target.checked }
                    : { hasGuests: event.target.checked }
                )
              }
            >
              {UNLESS[routine.unless].replace(' is on', '')} tonight
            </Switch>
          )}
          <Button
            color="text"
            className="text-link"
            onClick={() => {
              remove(routine.id);
              void navigate('/routines');
            }}
          >
            Delete this routine
          </Button>
        </div>
      </Sheet>
      <TryIt
        routine={routine}
        onAdd={step => set({ steps: [...routine.steps, step] })}
      />
    </>
  );
}

const schema = z.object({
  name: z.string().trim().min(1, 'Give it a name, like Piano practice').max(40),
  time: z.date({ error: 'Pick when it starts' }),
  days: z.enum(['every', 'weekdays', 'weekends', 'school']),
  step: z.string(),
});

function NewRoutine({ onClose }: { onClose: () => void }) {
  const inUnit = useDegreeWords();
  const { add, routines } = useRoutines();
  const navigate = useNavigate();
  const form = useForm({
    schema,
    defaultValues: {
      name: '',
      time: new Date(2027, 9, 7, 19, 0),
      days: 'every' as const,
      step: 'kitchen-on',
    },
  });
  return (
    <Modal
      active
      portal
      type="card"
      className="form-dialog"
      modalCardTitle="New routine"
      onClose={onClose}
    >
      <Form
        form={form}
        onSubmit={({ name, time, days, step }) => {
          const base =
            name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') || 'routine';
          let id = base;
          for (let at = 2; routines.some(one => one.id === id); at++)
            id = `${base}-${at}`;
          add({
            id,
            name,
            icon: 'wand-magic-sparkles',
            isOn: true,
            when: 'time',
            time: time.toTimeString().slice(0, 5),
            days,
            who: 'home',
            unless: 'never',
            steps: [step],
          });
          onClose();
          void navigate(`/routines/${id}`);
        }}
      >
        <Input label="Name" bind={form.field('name')} maxLength={40} />
        <TimeInput
          label="Starts at"
          bind={form.field('time')}
          openOnFocus={false}
          hourFormat="12"
          incrementMinutes={5}
        />
        <Select label="On" isFullwidth bind={form.field('days')}>
          {Object.entries(DAYS).map(([value, { list }]) => (
            <option key={value} value={value}>
              {list}
            </option>
          ))}
        </Select>
        <Select label="First, it should" isFullwidth bind={form.field('step')}>
          {STEPS.map(({ id, verb, what }) => (
            <option key={id} value={id}>
              {inUnit(`${verb} ${what}`)}
            </option>
          ))}
        </Select>
        <Buttons mt="5">
          <FormSubmit color="primary">Make it</FormSubmit>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
        </Buttons>
      </Form>
    </Modal>
  );
}

export function Routines() {
  const { id } = useParams();
  const { routines } = useRoutines();
  const [isAdding, setIsAdding] = useState(false);
  const navigate = useNavigate();
  const picked = id
    ? routines.find(one => one.id === id)
    : (routines.find(one => one.id === 'lock-up') ?? routines[0]);
  if (id && !picked) return <NotFound />;
  return (
    <Page
      title={id && picked ? picked.name : 'Routines'}
      heading="Routines"
      lead="Say it the way you’d say it to a babysitter, then try it on the house before you trust it."
      action={
        <Button color="primary" onClick={() => setIsAdding(true)}>
          <Icon name="plus" />
          <span>New routine</span>
        </Button>
      }
    >
      {isAdding && <NewRoutine onClose={() => setIsAdding(false)} />}
      <Columns isDesktop className="sheets">
        <Column sizeDesktop="3">
          <nav className="routine-list" aria-label="Routines">
            {routines.map(routine => (
              <Link
                key={routine.id}
                to={`/routines/${routine.id}`}
                preventScrollReset
                aria-current={routine.id === picked?.id ? 'page' : undefined}
              >
                <Icon name={routine.icon} />
                <span className="row-words">
                  <strong>{routine.name}</strong>
                  <span className="quiet">{whenOf(routine, sunset)}</span>
                </span>
                {!routine.isOn && <span className="quiet">Off</span>}
              </Link>
            ))}
          </nav>
          {picked && (
            <div className="routine-pick">
              <Dropdown
                label={
                  <span className="routine-now">
                    <Icon name={picked.icon} />
                    <span className="row-words">
                      <strong>{picked.name}</strong>
                      <span className="quiet">
                        {routines.indexOf(picked) + 1} of {routines.length},{' '}
                        {whenOf(picked, sunset).replace(/^./, one =>
                          one.toLowerCase()
                        )}
                      </span>
                    </span>
                  </span>
                }
              >
                {routines.map(routine => (
                  <Dropdown.Item
                    key={routine.id}
                    active={routine.id === picked.id}
                    onClick={() =>
                      void navigate(`/routines/${routine.id}`, {
                        preventScrollReset: true,
                      })
                    }
                  >
                    <Icon name={routine.icon} className="item-icon" />
                    {routine.name}
                    {!routine.isOn && ', off'}
                  </Dropdown.Item>
                ))}
              </Dropdown>
            </div>
          )}
        </Column>
        <Column>
          {picked ? (
            <Editor key={picked.id} routine={picked} />
          ) : (
            <Sheet>
              <Title as="h2" size="5">
                No routines yet
              </Title>
              <p className="quiet">
                The house does nothing by itself until it has one.
              </p>
            </Sheet>
          )}
        </Column>
      </Columns>
    </Page>
  );
}
