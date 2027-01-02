import { useRef, useState, type DragEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Dropdown,
  Icon,
  Input,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  askingFor,
  daysFrom,
  hourly,
  isLate,
  jobOf,
  nextText,
  office as desk,
  openJobs,
  several,
  SOURCES,
  STAGES,
  useOffice,
  waitOf,
  whyNot,
  type Applicant,
  type Job,
  type Says,
  type Source,
  type Stage,
} from '../bakehouse';
import { ChairIcon } from '../composites/Chair';
import { Face } from '../composites/Face';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { RoomDialog } from '../composites/Write';
import { NotFound } from './NotFound';

export function HiringHome() {
  const [first] = openJobs(useOffice());
  return first ? (
    <Navigate to={`/hiring/${first.id}`} replace />
  ) : (
    <PageHead
      title="Every chair is taken"
      text="There’s no job open. The next time somebody leaves, their chair shows up here."
    />
  );
}

const SAYS_OPTIONS: { value: Says; name: string }[] = [
  { value: 'she', name: 'She' },
  { value: 'he', name: 'He' },
  { value: 'they', name: 'They' },
];
const answerLine = z.string().trim().max(120, 'Keep it to 120 letters');

/** For whoever walks in or calls, and didn't use the website. */
function AddForm({ job, onClose }: { job: Job; onClose: () => void }) {
  const form = useForm({
    schema: z.object({
      name: z
        .string()
        .trim()
        .min(1, 'Ask for a name')
        .max(40, 'Keep it to 40 letters'),
      says: z.enum(['she', 'he', 'they']),
      from: z.enum(['site', 'window', 'college', 'known']),
      about: answerLine,
      why: answerLine,
      start: answerLine,
    }),
    defaultValues: {
      name: '',
      says: 'they' as Says,
      from: 'window' as Source,
      about: '',
      why: '',
      start: '',
    },
  });
  return (
    <Form
      form={form}
      onSubmit={({ name, says, from, about, why, start }) => {
        const words = [about, why, start].map(text => text || 'Didn’t say');
        desk.apply({
          name,
          says,
          from,
          job: job.id,
          told: [words[0]!, words[1]!, words[2]!],
        });
        say(`${name} is on the path, and waiting to hear from you.`);
        onClose();
      }}
    >
      <Input label="Name" autoComplete="off" bind={form.field('name')} />
      <div className="field-pair">
        <Select label="Spoken of as" bind={form.field('says')}>
          {SAYS_OPTIONS.map(({ value, name }) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </Select>
        <Select label="Heard of us from" bind={form.field('from')}>
          {Object.entries(SOURCES).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </Select>
      </div>
      <Input
        label={job.asks[0]}
        autoComplete="off"
        bind={form.field('about')}
      />
      <Input label={job.asks[1]} autoComplete="off" bind={form.field('why')} />
      <Input
        label={job.asks[2]}
        autoComplete="off"
        bind={form.field('start')}
      />
      <FormSubmit color="primary" isFullwidth>
        Add to the path
      </FormSubmit>
    </Form>
  );
}

const MOVING = 'application/x-trestleby';

function Card({
  one,
  onMove,
}: {
  one: Applicant;
  onMove: (one: Applicant, stage: Stage) => void;
}) {
  const office = useOffice();
  const to = `/hiring/${one.job}/${one.id}`;
  const isWaiting = waitOf(one) !== undefined;
  const does = one.stage === 'New' ? 'Read it' : 'Notes';
  return (
    <li
      className="path-person"
      data-who={one.id}
      draggable
      onDragStart={event => {
        event.dataTransfer.setData(MOVING, one.id);
        event.dataTransfer.effectAllowed = 'move';
      }}
    >
      <div className="path-person-head">
        <Face
          name={one.name}
          look={isLate(one) ? 'late' : isWaiting ? 'waiting' : 'soft'}
        />
        <Title as="h3">{one.name}</Title>
        <Dropdown
          right
          className="move"
          label={`Move ${one.name}`}
          icon={<Icon name="ellipsis" />}
        >
          {STAGES.filter(stage => stage !== one.stage).map(stage => {
            const reason = whyNot(office, one, stage);
            return (
              <Dropdown.Item
                key={stage}
                as="button"
                type="button"
                disabled={Boolean(reason)}
                onClick={() => onMove(one, stage)}
              >
                Move to {stage}
                {reason && <small>{reason}</small>}
              </Dropdown.Item>
            );
          })}
        </Dropdown>
      </div>
      <p className={isLate(one) ? 'is-late' : 'is-quiet'}>{nextText(one)}</p>
      <div className="path-person-does">
        <Button
          as={Link}
          to={to}
          size="small"
          aria-label={`${does}: ${one.name}`}
        >
          {does}
        </Button>
        {isWaiting && one.stage !== 'New' && (
          <Button
            as={Link}
            to={`${to}#next`}
            size="small"
            aria-label={`Answer ${one.name}`}
          >
            Answer
          </Button>
        )}
      </div>
    </li>
  );
}

const EMPTY: Record<Stage, string> = {
  New: 'Nobody new.',
  Talk: 'Nobody yet.',
  'Trial shift': 'Nobody yet.',
  Offer: 'Nobody yet. An offer needs two people’s notes.',
};

export function Hiring() {
  const { job: id = '' } = useParams();
  const job = jobOf(useOffice(), id);
  if (!job) return <NotFound />;
  return <Open key={id} job={job} />;
}

function Open({ job }: { job: Job }) {
  const office = useOffice();
  const [dialog, setDialog] = useState<'advert' | 'add'>();
  const [over, setOver] = useState<Stage>();
  const boardRef = useRef<HTMLDivElement>(null);
  const asking = askingFor(office, job.id);
  const close = () => setDialog(undefined);

  const move = (one: Applicant, stage: Stage) => {
    const reason = whyNot(office, one, stage);
    if (reason) {
      say(`${one.name} can’t go there. ${reason}.`);
      return;
    }
    desk.move(one.id, stage);
    say(
      `${one.name} is at ${stage.toLowerCase()}.${waitOf(one) === undefined ? '' : ' That says nothing to them, so they’re still waiting.'}`
    );
    // The card is somewhere else now, and so is the button that was pressed.
    requestAnimationFrame(() =>
      boardRef.current
        ?.querySelector<HTMLElement>(
          `[data-who="${CSS.escape(one.id)}"] .move button`
        )
        ?.focus()
    );
  };
  const drop = (event: DragEvent, stage: Stage) => {
    event.preventDefault();
    setOver(undefined);
    const one = asking.find(
      each => each.id === event.dataTransfer.getData(MOVING)
    );
    if (one && one.stage !== stage) move(one, stage);
  };

  const filled = job.filledOn && {
    title: job.title,
    text: 'This chair is taken, and its path is gone.',
  };
  return (
    <>
      <PageHead
        title={job.title}
        text={
          filled
            ? filled.text
            : `Empty ${several(daysFrom(job.emptySince), 'day')}, since ${job.why}. ${job.where}.`
        }
        face={<ChairIcon />}
      >
        <Button onClick={() => setDialog('advert')}>
          <Icon name="file-lines" variant="regular" />
          <span>The advert</span>
        </Button>
        {!filled && (
          <Button color="primary" onClick={() => setDialog('add')}>
            <Icon name="plus" />
            <span>Add someone</span>
          </Button>
        )}
      </PageHead>
      <div className="site-row page">
        <nav className="job-tabs" aria-label="Empty chairs">
          {openJobs(office).map(each => (
            <Link
              key={each.id}
              to={`/hiring/${each.id}`}
              aria-current={each.id === job.id ? 'page' : undefined}
            >
              {each.title} <span>{askingFor(office, each.id).length}</span>
            </Link>
          ))}
        </nav>
        {!filled && (
          <>
            <div className="stages" ref={boardRef}>
              {STAGES.map(stage => {
                const here = asking.filter(one => one.stage === stage);
                return (
                  <section
                    key={stage}
                    className={`stage ${over === stage ? 'is-over' : ''}`}
                    onDragOver={event => {
                      if (!event.dataTransfer.types.includes(MOVING)) return;
                      event.preventDefault();
                      setOver(stage);
                    }}
                    onDragLeave={() => setOver(undefined)}
                    onDrop={event => drop(event, stage)}
                  >
                    <div className="stage-head">
                      <Title as="h2">{stage}</Title>
                      <span>{here.length}</span>
                    </div>
                    {here.length ? (
                      <ul>
                        {here.map(one => (
                          <Card key={one.id} one={one} onMove={move} />
                        ))}
                      </ul>
                    ) : (
                      <p className="is-quiet stage-empty">{EMPTY[stage]}</p>
                    )}
                  </section>
                );
              })}
            </div>
            <p className="is-quiet stages-foot">
              In each column, whoever came first is first. Trestleby doesn’t
              score anyone or put them in order.
            </p>
          </>
        )}
      </div>
      <RoomDialog
        title={`${job.title}: the advert`}
        isOpen={dialog === 'advert'}
        onClose={close}
      >
        <p>{job.advert}</p>
        <dl className="facts">
          <div>
            <dt>Where and when</dt>
            <dd>{job.where}</dd>
          </div>
          <div>
            <dt>Pay</dt>
            <dd>{hourly(job.pay)}, and the trial shift is paid too</dd>
          </div>
          <div>
            <dt>What we ask</dt>
            <dd>Three questions, and no photo, age or address</dd>
          </div>
        </dl>
      </RoomDialog>
      <RoomDialog
        title={`Add someone for ${job.title.toLowerCase()}`}
        isOpen={dialog === 'add'}
        onClose={close}
      >
        <AddForm job={job} onClose={close} />
      </RoomDialog>
    </>
  );
}
