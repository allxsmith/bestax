// A form in steps: a row of steps, one step's fields at a time with Back and
// Continue, a summary of what's wrong that links to each field, an optional
// review of every answer, and a draft that waits in the browser. The page
// gives the steps and gets the answers back in `onSubmit`.
//
// Built from bestax-bulma. Icons are Font Awesome's.
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Box,
  Button,
  Checkbox,
  Column,
  Columns,
  DescriptionList,
  Divider,
  Flex,
  Icon,
  Link,
  Media,
  Paragraph,
  Span,
  Steps,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  REVIEW,
  clearDraft,
  readDraft,
  writeDraft,
  type Draft,
  type FieldProps,
  type FormStep,
  type Problems,
  type ReviewStep,
  type StepContext,
} from './flow';

export {
  clearDraft,
  type Draft,
  type FieldProps,
  type FormStep,
  type Problems,
  type ReviewStep,
  type StepContext,
} from './flow';

export interface StepFormOptions<A extends object, R = void> {
  /** The steps, in order. */
  steps: FormStep<A>[];
  /** The answers the form starts from, one key per answer. */
  initial: A;
  /** Ends the form in a review of every answer. */
  review?: ReviewStep;
  /**
   * Sends the answers once the last step is valid. What it resolves to is
   * handed to `sent`. What it throws is shown, and the visitor stays.
   */
  onSubmit: (answers: A) => Promise<R> | R;
  /** What the last button says. "Submit" when left out. */
  submitLabel?: string;
  /**
   * Keeps a half-filled form in the browser. `omit` names the answers never
   * kept, such as a signature.
   */
  draft?: Draft & { omit?: Array<keyof A & string> };
  /**
   * The current step's `id`, for a page that keeps it, in the address say,
   * with `onStepChange`. A step the visitor hasn't reached is never shown:
   * the form stays on the furthest one they have, and says so through
   * `onStepChange`.
   */
  step?: string;
  /** Called with the `id` of the step the form moves to. */
  onStepChange?: (id: string) => void;
}

/** A step as the form walks it: one of the page's, or the review. */
interface Walked<A> {
  id: string;
  label: string;
  title: string;
  intro?: ReactNode;
  own?: FormStep<A>;
}

export interface StepFormState<A extends object, R = void> {
  /** Prefixes every id the form writes. */
  id: string;
  /** The steps a visitor meets, the review last. */
  walked: Walked<A>[];
  /** Where the visitor is, counted from 0. */
  index: number;
  /** The furthest step reached. */
  reached: number;
  /** What the current step is drawn with. */
  context: StepContext<A>;
  /** The problems as the summary lists them. */
  problemList: Array<{ name: string; problem: string }>;
  /** What sending, or a step's `onNext`, threw. */
  error: string | undefined;
  /** What `onSubmit` resolved to, once sent. */
  result: { value: R } | undefined;
  review: ReviewStep | undefined;
  acknowledged: boolean;
  setAcknowledged: (ticked: boolean) => void;
  submitLabel: string;
  /** Counts moves and failed tries, so the body can move focus after each. */
  moved: number;
  failed: number;
}

const ACKNOWLEDGEMENT = 'acknowledgement';
const none = {};

/** Whether a check found anything: a key with no words is no problem. */
const hasProblems = (found?: object) =>
  Object.values(found ?? {}).some(problem => typeof problem === 'string');

/**
 * The form's state, for a page that places the row of steps and the body
 * itself (`StepFormSteps` and `StepFormBody`). `StepForm` is both together.
 */
export function useStepForm<A extends object, R = void>({
  steps,
  initial,
  review,
  onSubmit,
  submitLabel = 'Submit',
  draft,
  step: controlled,
  onStepChange,
}: StepFormOptions<A, R>): StepFormState<A, R> {
  const id = useId();
  // A draft comes back at the step it was left on, or at the first step that
  // has to be gone through again: one it no longer satisfies, since an answer
  // left out of the draft has to be typed again, or one that asks a server,
  // whose answer may have changed since.
  const [start] = useState(() => {
    const saved = readDraft<A>(draft);
    const answers: A = { ...initial, ...saved?.answers };
    const list = steps.filter(step => !step.when || step.when(answers));
    const ids = [...list.map(step => step.id), ...(review ? [REVIEW] : [])];
    if (!saved) return { answers, step: ids[0], seen: ids.slice(0, 1) };
    let reached = Math.max(0, Math.min(saved.reached, ids.length - 1));
    const again = list.findIndex((step, at) => {
      if (at >= reached) return false;
      if (step.onNext) return true;
      // An answer JSON couldn't keep whole may make a check throw.
      try {
        return hasProblems(step.validate?.(answers));
      } catch {
        return true;
      }
    });
    if (again >= 0) reached = again;
    const at = ids.indexOf(saved.step);
    return {
      answers,
      step: at < 0 || at > reached ? ids[reached] : saved.step,
      seen: ids.slice(0, reached + 1),
    };
  });
  const [answers, setAnswers] = useState<A>(start.answers);
  // The answers as of the last change, for code that runs after a wait.
  const latestRef = useRef(start.answers);
  const [own, setOwn] = useState(start.step);
  // The steps the visitor has reached, by id: a position would name another
  // step once an answer adds or removes one before it.
  const [seen, setSeen] = useState(start.seen);
  const [problems, setProblems] = useState<Problems<A>>(none);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ value: R }>();
  const [acknowledged, setAcknowledged] = useState(false);
  const [moved, setMoved] = useState(0);
  const [failed, setFailed] = useState(0);

  const walk = useCallback(
    (from: A): Walked<A>[] => [
      ...steps
        .filter(step => !step.when || step.when(from))
        .map(step => ({
          id: step.id,
          label: step.label,
          title: step.title,
          intro: step.intro,
          own: step,
        })),
      ...(review
        ? [
            {
              id: REVIEW,
              label: review.label ?? 'Review',
              title: review.title ?? 'Check your answers',
              intro: review.intro,
            },
          ]
        : []),
    ],
    [steps, review]
  );
  const walked = useMemo(() => walk(answers), [walk, answers]);
  const reached = Math.max(
    0,
    walked.findLastIndex(step => seen.includes(step.id))
  );
  const wanted = walked.findIndex(step => step.id === own);
  // A step that has gone, or one not reached yet, shows the furthest reached.
  const index = wanted < 0 || wanted > reached ? reached : wanted;
  const current = walked[index];
  const shown = current?.id;

  useEffect(() => {
    if (!draft || draft.storage === 'off' || result || !shown) return;
    const kept = { ...answers } as Record<string, unknown>;
    for (const name of draft.omit ?? []) delete kept[name];
    writeDraft(draft, { answers: kept, step: shown, reached });
    // The draft's own fields, so a new object each render writes nothing.
  }, [answers, shown, reached, result, draft?.storage, draft?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Puts the form on a step, without telling the page. */
  const place = (to: number, list = walked) => {
    const next = list[to];
    if (!next) return;
    setOwn(next.id);
    setSeen(was => [
      ...new Set([...was, ...list.slice(0, to + 1).map(step => step.id)]),
    ]);
    setProblems(none);
    setError(undefined);
    if (next.id !== REVIEW) setAcknowledged(false);
    setMoved(count => count + 1);
  };

  const moveTo = (to: number, list = walked) => {
    place(to, list);
    if (list[to]) onStepChange?.(list[to].id);
  };

  const fail = (found: Problems<A>) => {
    setProblems(found);
    setFailed(count => count + 1);
  };

  const check = (at: Walked<A>, from: A): Problems<A> => {
    if (at.own) return at.own.validate?.(from) ?? {};
    return review?.acknowledgement && !acknowledged
      ? ({
          [ACKNOWLEDGEMENT]:
            review.acknowledgementProblem ?? 'Tick the box to go on',
        } as Problems<A>)
      : {};
  };

  const apply = (more: Partial<A>) => {
    latestRef.current = { ...latestRef.current, ...more };
    setAnswers(latestRef.current);
  };

  /**
   * After a change, a step from `from` on that asks a server has to ask it
   * again, so nothing past the first of them counts as reached.
   */
  const askAgain = (from: number, list: Walked<A>[]) => {
    const asks = list.findIndex((step, at) => at >= from && step.own?.onNext);
    if (asks < 0) return;
    const kept = list.slice(0, asks + 1).map(step => step.id);
    setSeen(was => was.filter(step => kept.includes(step)));
  };

  const next = async () => {
    if (busy || !current || result) return;
    const found = check(current, answers);
    if (hasProblems(found)) return fail(found);
    setProblems(none);
    setError(undefined);
    setBusy(true);
    try {
      const more = await current.own?.onNext?.(answers);
      // What was typed during the wait is kept, under what the step learned.
      if (more) apply(more);
      const now = latestRef.current;
      const list = walk(now);
      const here = list.findIndex(step => step.id === current.id);
      if (more) askAgain(here + 1, list);
      if (here + 1 < list.length) return moveTo(here + 1, list);
      const value = await onSubmit(now);
      clearDraft(draft);
      setResult({ value });
      setMoved(count => count + 1);
    } catch (thrown) {
      setError(
        thrown instanceof Error && thrown.message
          ? thrown.message
          : "That didn't go through. Try again."
      );
      setFailed(count => count + 1);
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    if (!busy && index > 0) moveTo(index - 1);
  };

  /**
   * Goes to a reached step with `move`. Going forward again passes each step
   * between, so none is left wrong: it stops on the first that is.
   */
  const travel = (to: string, move: (at: number) => void) => {
    const target = walked.findIndex(step => step.id === to);
    if (busy || result || target < 0 || target > reached || target === index)
      return;
    for (let at = index; at < target; at++) {
      const found = check(walked[at], answers);
      if (hasProblems(found)) {
        if (at !== index) move(at);
        fail(found);
        return;
      }
    }
    move(target);
  };
  const goTo = (to: string) => travel(to, moveTo);

  // A page that keeps the step asks for one by changing `step`, as the
  // browser's Back does. It is taken as a visitor's own move would be, while
  // rendering, so the step it left is never drawn under the new address.
  const [asked, setAsked] = useState<string>();
  if (controlled !== asked) {
    setAsked(controlled);
    if (controlled !== undefined) travel(controlled, place);
  }
  // The page is told where the form is when that isn't where it asked.
  useEffect(() => {
    if (controlled !== undefined && shown && controlled !== shown)
      onStepChange?.(shown);
    // Only a new `step` is a request: the form's own moves report themselves.
  }, [controlled]); // eslint-disable-line react-hooks/exhaustive-deps

  const merge = (more: Partial<A>) => {
    apply(more);
    setProblems(was => {
      const names = Object.keys(more).filter(name => name in was);
      if (!names.length) return was;
      const left: Record<string, string | undefined> = { ...was };
      for (const name of names) delete left[name];
      return left as Problems<A>;
    });
    // The steps are the ones the new answers give: one may have come or gone.
    const list = walk(latestRef.current);
    askAgain(
      list.findIndex(step => step.id === shown),
      list
    );
  };

  const context: StepContext<A> = {
    answers,
    set: (name, value) => merge({ [name]: value } as unknown as Partial<A>),
    merge,
    problems,
    field: (name): FieldProps => ({
      id: `${id}-${name}`,
      message: problems[name],
      messageColor: 'danger',
      color: problems[name] ? 'danger' : undefined,
      'aria-invalid': problems[name] ? true : undefined,
    }),
    next: () => void next(),
    back,
    goTo,
    busy,
  };

  return {
    id,
    walked,
    index,
    reached,
    context,
    problemList: Object.entries(problems).flatMap(([name, problem]) =>
      typeof problem === 'string' ? [{ name, problem }] : []
    ),
    error,
    result,
    review,
    acknowledged,
    setAcknowledged: ticked => {
      setAcknowledged(ticked);
      if (ticked) setProblems(none);
    },
    submitLabel,
    moved,
    failed,
  };
}

export interface StepFormStepsProps<A extends object, R = void> {
  form: StepFormState<A, R>;
  /** The color of the current and completed steps. Primary when left out. */
  color?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
}

/**
 * The row of steps. A step already reached is a button back to it, and on a
 * phone the row draws smaller.
 */
export function StepFormSteps<A extends object, R = void>({
  form,
  color = 'primary',
}: StepFormStepsProps<A, R>) {
  const { walked, index, reached, result, context } = form;
  return (
    <Steps
      aria-label="Progress"
      role="group"
      color={color}
      mobileMode="compact"
      value={result ? walked.length : index}
      onStepClick={at => context.goTo(walked[at].id)}
      items={walked.map((step, at) => ({
        label: step.label,
        // The number in the color's shade that reads on the page, light or dark.
        icon: !result && at === index && (
          <Span textColor={color} colorShade="on-scheme">
            {at + 1}
          </Span>
        ),
        completedIcon: <Icon name="check" size="small" />,
        clickable: !result && at <= reached && at !== index,
      }))}
    />
  );
}

export interface StepFormBodyProps<A extends object, R = void> {
  form: StepFormState<A, R>;
  /** The level of each step's heading. `h2` when left out. */
  heading?: 'h1' | 'h2' | 'h3';
  /** Shown in the step's place once the form is sent, from `onSubmit`'s answer. */
  sent?: (result: R, answers: A) => ReactNode;
}

/** The current step in a box: its heading, what's wrong, its fields, Back and Continue. */
export function StepFormBody<A extends object, R = void>({
  form,
  heading = 'h2',
  sent,
}: StepFormBodyProps<A, R>) {
  const { id, walked, index, context, problemList, error, result, review } =
    form;
  const step = walked[index];
  const sentRef = useRef<HTMLDivElement>(null);

  // A new step starts at its heading, and a failed try at what went wrong,
  // so a screen reader says each and a long step scrolls back up to it.
  const { moved, failed } = form;
  const seenRef = useRef({ moved, failed });
  useEffect(() => {
    if (moved !== seenRef.current.moved)
      (sentRef.current ?? document.getElementById(`${id}-heading`))?.focus();
    else if (failed !== seenRef.current.failed)
      document.getElementById(`${id}-problems`)?.focus();
    seenRef.current = { moved, failed };
  }, [moved, failed, id]);

  if (result && sent)
    return (
      <div ref={sentRef} tabIndex={-1} role="status">
        {sent(result.value, context.answers)}
      </div>
    );
  if (!step) return null;

  const last = index === walked.length - 1;
  const nextLabel = step.own?.next ?? (last ? form.submitLabel : 'Continue');
  const nextIcon = step.own?.nextIcon ?? (last ? 'check' : 'arrow-right');
  const acknowledgementProblem = context.problems[
    ACKNOWLEDGEMENT as keyof typeof context.problems
  ] as string | undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    context.next();
  };

  return (
    <Box p="5">
      {/* The browser's own bubbles are off: the summary below says more. */}
      <form noValidate onSubmit={submit} aria-labelledby={`${id}-heading`}>
        <Paragraph
          textSize="7"
          textWeight="semibold"
          textColor="primary"
          colorShade="on-scheme"
          textTransform="uppercase"
          mb="1"
        >
          Step {index + 1} of {walked.length}
        </Paragraph>
        <Title
          as={heading}
          id={`${id}-heading`}
          tabIndex={-1}
          textSize="3"
          mb={step.intro ? '2' : '5'}
        >
          {step.title}
        </Title>
        {step.intro && (
          <Paragraph textColor="grey" mb="5">
            {step.intro}
          </Paragraph>
        )}

        {(problemList.length > 0 || error) && (
          <Box
            id={`${id}-problems`}
            hasShadow={false}
            bgColor="danger"
            backgroundColorShade="soft"
            role="alert"
            tabIndex={-1}
            p="4"
            mb="5"
          >
            <Media>
              <Media.Left>
                <Icon
                  name="circle-exclamation"
                  textColor="danger"
                  colorShade="bold"
                />
              </Media.Left>
              <Media.Content>
                <Paragraph
                  textColor="danger"
                  colorShade="bold"
                  textWeight="semibold"
                >
                  {error ??
                    (problemList.length === 1
                      ? 'One thing needs a look'
                      : `${problemList.length} things need a look`)}
                </Paragraph>
                {!error && (
                  <ul>
                    {problemList.map(({ name, problem }) => (
                      <li key={name}>
                        <Link
                          href={`#${id}-${name}`}
                          textColor="danger"
                          colorShade="bold"
                          onClick={event => {
                            // An address ending in the field's id would
                            // scroll to it and leave the keyboard where it
                            // was.
                            event.preventDefault();
                            document.getElementById(`${id}-${name}`)?.focus();
                          }}
                        >
                          {problem}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Media.Content>
            </Media>
          </Box>
        )}

        {step.own ? (
          step.own.render(context)
        ) : (
          <>
            {walked.map(
              listed =>
                listed.own?.summary && (
                  <Box
                    key={listed.id}
                    hasShadow={false}
                    bgColor="scheme-main-bis"
                    p="4"
                    mb="4"
                  >
                    <Flex justifyContent="space-between" alignItems="center">
                      <Title as="h3" textSize="6" mb="0">
                        {listed.label}
                      </Title>
                      <Button
                        type="button"
                        size="small"
                        aria-label={`Change ${listed.label}`}
                        onClick={() => context.goTo(listed.id)}
                      >
                        <Icon name="pen" size="small" />
                        <span>Change</span>
                      </Button>
                    </Flex>
                    <DescriptionList hasDividers mt="3">
                      {listed.own.summary(context.answers).map(([k, v]) => (
                        <DescriptionList.Item key={k} label={k} value={v} />
                      ))}
                    </DescriptionList>
                  </Box>
                )
            )}
            {review?.acknowledgement && (
              <>
                <Checkbox
                  id={`${id}-${ACKNOWLEDGEMENT}`}
                  required
                  checked={form.acknowledged}
                  onChange={event => form.setAcknowledged(event.target.checked)}
                  aria-invalid={acknowledgementProblem ? true : undefined}
                  aria-describedby={
                    acknowledgementProblem
                      ? `${id}-${ACKNOWLEDGEMENT}-problem`
                      : undefined
                  }
                >
                  {' '}
                  {review.acknowledgement}
                </Checkbox>
                {acknowledgementProblem && (
                  <Paragraph
                    id={`${id}-${ACKNOWLEDGEMENT}-problem`}
                    textSize="7"
                    textColor="danger"
                    colorShade="on-scheme"
                    mt="1"
                  >
                    {acknowledgementProblem}
                  </Paragraph>
                )}
              </>
            )}
          </>
        )}

        {step.own?.actions !== false && (
          <>
            <Divider mt="5" mb="5" />
            <Flex
              justifyContent={index > 0 ? 'space-between' : 'flex-end'}
              alignItems="center"
              flexWrap="wrap"
              gap="3"
            >
              {index > 0 && (
                <Button
                  type="button"
                  color="ghost"
                  onClick={context.back}
                  disabled={context.busy}
                >
                  <Icon name="arrow-left" />
                  <span>Back</span>
                </Button>
              )}
              <Button type="submit" color="primary" isLoading={context.busy}>
                <span>{nextLabel}</span>
                <Icon name={nextIcon} />
              </Button>
            </Flex>
          </>
        )}
      </form>
    </Box>
  );
}

export interface StepFormProps<A extends object, R = void>
  extends
    StepFormOptions<A, R>,
    Omit<StepFormBodyProps<A, R>, 'form'>,
    Omit<StepFormStepsProps<A, R>, 'form'> {
  /**
   * Shown beside the step from the desktop up and under it on a phone: what
   * is being applied for, or a note. Given the step, it can change with it,
   * and a step it returns nothing for takes the whole width.
   */
  aside?: ReactNode | ((step: StepContext<A>, id: string) => ReactNode);
}

/**
 * A form in steps, to drop into any page: it brings no section or container
 * of its own. `useStepForm` with `StepFormSteps` and `StepFormBody` is the
 * same form for a page that puts the row of steps somewhere else.
 */
export function StepForm<A extends object, R = void>({
  aside,
  heading,
  sent,
  color,
  ...options
}: StepFormProps<A, R>) {
  const form = useStepForm(options);
  const beside =
    typeof aside === 'function'
      ? aside(form.context, form.walked[form.index]?.id ?? '')
      : aside;
  const body = <StepFormBody form={form} heading={heading} sent={sent} />;
  const wide = !beside || Boolean(form.result && sent);
  return (
    <div>
      <StepFormSteps form={form} color={color} />
      {/* One tree whether or not there's an aside, so the step keeps its place. */}
      <Columns mt="4">
        <Column sizeDesktop={wide ? 'full' : '8'}>{body}</Column>
        {!wide && <Column sizeDesktop="4">{beside}</Column>}
      </Columns>
    </div>
  );
}
