import { useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import { RadioCard, Radios, TextArea } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  ANSWERS,
  DRAFT,
  firstName,
  jobOf,
  ME,
  office as desk,
  personOf,
  SAYS,
  TALK_QUESTIONS,
  toWrite,
  useOffice,
  type Applicant,
  type MeetKind,
  type Said,
} from '../bakehouse';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { NotFound } from './NotFound';

const given = z
  .enum(['', ...ANSWERS])
  .refine((said): said is Said => said !== '', 'Pick the nearest one');
const saw = z.string().trim().max(300, 'Keep it to 300 letters');
const schema = z.object({
  said0: given,
  saw0: saw,
  said1: given,
  saw1: saw,
  said2: given,
  saw2: saw,
});
const PARTS = [
  { said: 'said0', saw: 'saw0' },
  { said: 'said1', saw: 'saw1' },
  { said: 'said2', saw: 'saw2' },
] as const;

/** The form on somebody's phone after a talk or a trial shift. */
export function NotesPage() {
  const { job = '', applicant = '', by = '' } = useParams();
  const office = useOffice();
  const one = office.applicants.find(
    each => each.id === applicant && each.job === job
  );
  const kind = (['trial', 'talk'] as const).find(
    each => one && !one.ended && toWrite(one, each).includes(by)
  );
  if (!one || !kind) return <NotFound />;
  return <NotesForm key={`${one.id} ${by}`} one={one} by={by} kind={kind} />;
}

function NotesForm({
  one,
  by,
  kind,
}: {
  one: Applicant;
  by: string;
  kind: MeetKind;
}) {
  const navigate = useNavigate();
  const office = useOffice();
  const draft = DRAFT[`${one.id}/${by}`];
  const form = useForm({
    schema,
    defaultValues: {
      said0: draft?.[0]?.said ?? '',
      saw0: draft?.[0]?.saw ?? '',
      said1: draft?.[1]?.said ?? '',
      saw1: draft?.[1]?.saw ?? '',
      said2: draft?.[2]?.said ?? '',
      saw2: draft?.[2]?.saw ?? '',
    },
  });
  const back = `/hiring/${one.job}/${one.id}`;
  const writer = personOf(office, by)!;
  const isMine = by === ME;
  const questions =
    kind === 'trial' ? jobOf(office, one.job)!.questions : TALK_QUESTIONS;
  return (
    <>
      <PageHead
        back={{ to: back, name: one.name }}
        title={`Your notes on the ${kind === 'trial' ? 'trial shift' : 'talk'}`}
        text="Write what you saw, not what you guessed."
      />
      <div className="site-row page is-narrow">
        {!isMine && (
          <p className="as-who">
            This is what {firstName(writer.name)} has on{' '}
            {SAYS[writer.says].their} phone. In the demo you can fill it in for{' '}
            {SAYS[writer.says].them}.
          </p>
        )}
        <Sheet className="notes-form">
          <Form
            form={form}
            onSubmit={values => {
              desk.note(one.id, {
                by,
                kind,
                answers: PARTS.map(part => ({
                  said: values[part.said],
                  saw: values[part.saw],
                })),
              });
              say(
                isMine
                  ? 'Your notes are in, and now you can read the others.'
                  : `${firstName(writer.name)}’s notes are in.`
              );
              void navigate(back);
            }}
          >
            {PARTS.map((part, at) => (
              <div key={part.said} className="notes-part">
                <Radios
                  as="fieldset"
                  className="choices is-thirds"
                  label={questions[at]}
                  bind={form.field(part.said)}
                >
                  {ANSWERS.map(said => (
                    <RadioCard
                      key={said}
                      value={said}
                      title={said}
                      hasIndicator={false}
                    />
                  ))}
                </Radios>
                <TextArea
                  aria-label={`${questions[at]}: what did you see?`}
                  placeholder={
                    kind === 'trial'
                      ? 'What did you see?'
                      : 'What did you hear?'
                  }
                  rows={2}
                  bind={form.field(part.saw)}
                />
              </div>
            ))}
            <FormSubmit color="primary" isFullwidth>
              Send your notes
            </FormSubmit>
            <p className="is-quiet notes-after">
              You’ll see everyone else’s after this.
            </p>
          </Form>
        </Sheet>
      </div>
    </>
  );
}
