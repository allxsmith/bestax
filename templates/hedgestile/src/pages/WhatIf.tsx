import { useDeferredValue, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Icon,
  IconButton,
  Input,
  Modal,
  StatusRegion,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Dial } from '../composites/Dial';
import { Hills, HillsKey } from '../composites/Hills';
import { Marks, Of } from '../composites/Marks';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useDraft, whatIfAddress } from '../composites/useDraft';
import { useKeptFocus } from '../composites/useKeptFocus';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import {
  at,
  changesOf,
  CHOICE_NAMES,
  inWords,
  keepVersion,
  money,
  MOST_VERSIONS,
  NEVER,
  over,
  putAway,
  putInUse,
  RANGES,
  removeVersion,
  resultOf,
  roundMoney,
  sayChoice,
  sayShort,
  stilesOf,
  STUDENT,
  usePlan,
  versionLine,
  whatIfHeadline,
  whatIfSummary,
  when,
  type Choices,
  type Result,
  type Version,
} from '../plan';

const textOf = ({ text }: { text: string }) => text;
const houseBy = ({ houseAt }: Result) => {
  const month = at(houseAt, 0.5);
  return month === NEVER ? 'Not reached' : when(month);
};

function Compared({
  draft,
  result,
  planned,
}: {
  draft: Choices;
  result: Result;
  planned: Result;
}) {
  const { plan, givens } = usePlan();
  const extra = over(draft, givens);
  const rows = [
    [
      `Runs that last to ${givens.lastTo}`,
      `${planned.lasts} of 100`,
      `${result.lasts} of 100`,
    ],
    [
      'When work stops, the middle run',
      roundMoney(planned.stop.half),
      roundMoney(result.stop.half),
    ],
    [
      'When work stops, one in ten is under',
      roundMoney(planned.stop.nine),
      roundMoney(result.stop.nine),
    ],
    [
      `College, all ${inWords(STUDENT.years)} years paid`,
      `${planned.collegePaid} of 100`,
      `${result.collegePaid} of 100`,
    ],
    ['The house deposit', houseBy(planned), houseBy(result)],
    [
      'Put away each month',
      money(putAway(plan, givens)),
      money(putAway(draft, givens)),
    ],
  ];
  return (
    <Sheet isFlush>
      <Table isFullwidth className="figures-table">
        <thead>
          <tr>
            <th scope="col">What you’d get</th>
            <th scope="col">The plan</th>
            <th scope="col">This one</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, before, now]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td className="is-quiet">{before}</td>
              <td>
                <strong>{now}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      {extra > 0 && (
        <div className="warning-foot">
          <Icon name="triangle-exclamation" />
          <p>
            That’s {money(extra)} a month more than you have left over today.{' '}
            <Link to="/budget">Find it in the budget</Link>
          </p>
        </div>
      )}
    </Sheet>
  );
}

function KeepForm({
  versions,
  onKeep,
  onClose,
}: {
  versions: readonly Version[];
  onKeep: (name: string) => void;
  onClose: () => void;
}) {
  const form = useForm({
    schema: z.object({
      name: z
        .string()
        .trim()
        .min(1, 'Give it a name')
        .max(40, 'Keep it to 40 letters')
        .refine(
          name =>
            !versions.some(
              each => each.name.toLowerCase() === name.toLowerCase()
            ),
          'There’s one by that name already'
        ),
    }),
    defaultValues: { name: '' },
  });
  const { errors, submitCount } = form.formState;
  const problem = submitCount > 0 && errors.name?.message;
  return (
    <Form form={form} onSubmit={({ name }) => onKeep(name)}>
      <Input
        bind={form.field('name')}
        label="What to call it"
        autoComplete="off"
        data-autofocus
      />
      <StatusRegion
        items={problem ? [{ id: String(submitCount), text: problem }] : []}
        describe={textOf}
      />
      <div className="form-actions">
        <FormSubmit color="primary">Keep it</FormSubmit>
        <Button type="button" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Form>
  );
}

function Versions() {
  const { versions, inUse, plan, givens } = usePlan();
  const [leaving, setLeaving] = useState<Version>();
  // Another tab can put it in use, or remove it, while this one asks.
  const canLeave =
    leaving !== undefined &&
    leaving.id !== inUse &&
    versions.some(({ id }) => id === leaving.id);
  // Then the question is over, even if that version comes back.
  if (leaving && !canLeave) setLeaving(undefined);
  const navigate = useNavigate();
  const headRef = useRef<HTMLDivElement>(null);
  // Removing a version takes its button away, which the dialog would have
  // given the focus back to as it closed.
  useKeptFocus(
    `${versions.length} ${inUse} ${canLeave}`,
    () => headRef.current
  );
  return (
    <Sheet className="versions">
      <div ref={headRef} tabIndex={-1}>
        <Title as="h2">Versions you’ve kept</Title>
      </div>
      <ul>
        {versions.map(version => {
          const isUsed = version.id === inUse;
          const { lasts } = resultOf(version.choices, givens);
          return (
            <li key={version.id} className={isUsed ? 'is-used' : undefined}>
              <div className="version-head">
                <Title as="h3">{version.name}</Title>
                {isUsed && (
                  <Tag className="used-tag">
                    <Icon name="check" size="small" />
                    <span>In use</span>
                  </Tag>
                )}
              </div>
              <p className="is-quiet">{versionLine(version.choices, plan)}</p>
              <div className="version-count">
                <Marks count={lasts} />
                <Of count={lasts} />
              </div>
              {isUsed ? (
                <p className="used-note is-quiet">
                  Every page follows this one.
                </p>
              ) : (
                <div className="version-actions">
                  <Button
                    as={Link}
                    to={whatIfAddress(plan, version.choices)}
                    preventScrollReset={false}
                    size="small"
                    aria-label={`Try it: ${version.name}`}
                  >
                    Try it
                  </Button>
                  <Button
                    size="small"
                    aria-label={`Use it: ${version.name}`}
                    onClick={() => {
                      putInUse(version.id);
                      void navigate('/what-if', {
                        replace: true,
                        preventScrollReset: true,
                      });
                      say(`“${version.name}” is the plan now.`);
                    }}
                  >
                    Use it
                  </Button>
                  <IconButton
                    size="small"
                    icon={<Icon name="trash-can" />}
                    aria-label={`Remove ${version.name}`}
                    title="Remove"
                    onClick={() => setLeaving(version)}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Modal
        active={canLeave}
        onClose={() => setLeaving(undefined)}
        modalCardTitle="Remove this version?"
        type="card"
        portal
      >
        <p>
          “{leaving?.name}” goes from this list for good. The plan in use stays
          as it is.
        </p>
        <div className="form-actions">
          <Button
            color="danger"
            onClick={() => {
              if (!leaving) return;
              removeVersion(leaving.id);
              say(`“${leaving.name}” is gone.`);
              setLeaving(undefined);
            }}
          >
            Remove it
          </Button>
          <Button onClick={() => setLeaving(undefined)}>Keep it</Button>
        </div>
      </Modal>
    </Sheet>
  );
}

const ORDER: (keyof Choices)[] = [
  'save',
  'stopAt',
  'spend',
  'house',
  'college',
  'returns',
];

export function WhatIf() {
  useTitle('What if');
  const isWide = useWide();
  const { plan, givens, versions } = usePlan();
  const { draft, change, putBack, settled } = useDraft(plan);
  const [hasMoved, setHasMoved] = useState(false);
  const [isNaming, setIsNaming] = useState(false);
  // A slider moves at once, and the runs follow when there's time for them.
  const tried = useDeferredValue(draft);
  const planned = resultOf(plan, givens);
  const result = resultOf(tried, givens);
  const count = changesOf(plan, tried).length;
  const title = whatIfHeadline(planned, result, count);
  const isFull = versions.length >= MOST_VERSIONS;
  return (
    <div className="page">
      <PageHead
        title={title}
        text={whatIfSummary(count)}
        action={
          <>
            <Button
              onClick={() => {
                putBack();
                say('The sliders are back to the plan.');
              }}
            >
              <Icon name="rotate-left" />
              <span>Put it back</span>
            </Button>
            <Button color="primary" onClick={() => setIsNaming(true)}>
              <Icon name="floppy-disk" />
              <span>Keep as a version</span>
            </Button>
          </>
        }
      />
      {/* Read out once the sliders rest, not at every step. */}
      <StatusRegion
        items={
          hasMoved && settled !== undefined
            ? [{ id: `at ${settled}`, text: title }]
            : []
        }
        describe={textOf}
      />
      <div className="trial">
        <Sheet className="dials">
          {ORDER.map(name => {
            const isChanged = draft[name] !== plan[name];
            return (
              <Dial
                key={name}
                name={CHOICE_NAMES[name]}
                value={draft[name]}
                range={RANGES[name]}
                say={amount => sayChoice(name, amount)}
                isChanged={isChanged}
                note={
                  isChanged
                    ? `Was ${sayShort(name, plan[name])}`
                    : name === 'returns'
                      ? 'As planned. Nobody knows this one'
                      : 'As planned'
                }
                onChange={amount => {
                  setHasMoved(true);
                  change(name, amount);
                }}
              />
            );
          })}
        </Sheet>
        <div className="trial-side">
          <Sheet className="sky-sheet">
            <Hills
              isInCard
              result={result}
              planned={planned}
              goals={stilesOf(tried, result)}
              height={isWide ? 390 : 300}
              label="Retirement savings with these changes"
              description={`What one run in four, half, three in four and nine in ten of a thousand runs have at least, in today’s dollars, until ${givens.lastTo}, beside half the runs in the plan. ${title}`}
            />
            <HillsKey hasPlanned />
          </Sheet>
          <Compared draft={tried} result={result} planned={planned} />
        </div>
      </div>
      <Versions />
      <Modal
        active={isNaming}
        onClose={() => setIsNaming(false)}
        modalCardTitle="Keep as a version"
        type="card"
        portal
      >
        {isFull ? (
          <>
            <p>
              There’s room for {inWords(MOST_VERSIONS)} versions, and that’s how
              many you have. Remove one first.
            </p>
            <div className="form-actions">
              <Button color="primary" onClick={() => setIsNaming(false)}>
                All right
              </Button>
            </div>
          </>
        ) : (
          isNaming && (
            <KeepForm
              versions={versions}
              onClose={() => setIsNaming(false)}
              onKeep={name => {
                keepVersion(name, draft);
                setIsNaming(false);
                say(`“${name}” is kept. The plan hasn’t changed.`);
              }}
            />
          )
        )}
      </Modal>
    </div>
  );
}
