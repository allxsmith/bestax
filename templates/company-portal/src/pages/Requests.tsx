import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useWatch } from 'react-hook-form';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Span,
  Steps,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Sign } from '../composites/Sign';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Card, Heading, PageTitle } from '../composites/Parts';
import {
  ASKS,
  DONE,
  KNOWN,
  STAGES,
  askOf,
  type AskId,
  type Request,
} from '../data/asks';
import { addNote, sendRequest, useStore } from '../data/store';

export function Requests() {
  const { requests } = useStore();
  const [params] = useSearchParams();
  const formRef = useRef<HTMLDivElement>(null);
  const [sent, setSent] = useState<string | null>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (sent) sentRef.current?.focus();
  }, [sent]);
  return (
    <>
      <PageTitle
        title="Requests"
        aside={
          <Button
            color="primary"
            onClick={() => document.getElementById('request-what')?.focus()}
          >
            <Icon name="plus" />
            <Span>New request</Span>
          </Button>
        }
      >
        What you’ve asked for, and where it has got to.
      </PageTitle>
      <div className="with-side">
        <div className="pile">
          {requests.map(request => (
            <div
              key={request.id}
              ref={request.id === sent ? sentRef : undefined}
              tabIndex={-1}
            >
              <RequestCard request={request} />
            </div>
          ))}
          <Card className="is-flush">
            <ul className="rows is-plain">
              {DONE.map(({ title, ask, when }) => (
                <li key={title}>
                  <b>{title}</b>
                  <span className="is-quiet is-small">
                    {askOf(ask)!.name}. {when}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div ref={formRef}>
          <NewRequest
            // A link that fills it in starts it again.
            key={`${params.toString()}|${sent}`}
            ask={sent ? undefined : askOf(params.get('for'))?.id}
            what={sent ? undefined : (params.get('what') ?? undefined)}
            onSent={setSent}
          />
        </div>
      </div>
    </>
  );
}

function RequestCard({ request }: { request: Request }) {
  const { id, title, ask, icon, stage, word, sent, more, notes } = request;
  const [isOpen, setIsOpen] = useState(false);
  const [note, setNote] = useState('');
  const boxRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isOpen) boxRef.current?.focus();
  }, [isOpen]);
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!note.trim()) return boxRef.current?.focus();
    addNote(id, note.trim());
    setNote('');
    setIsOpen(false);
    buttonRef.current?.focus();
  };
  return (
    <Card aria-label={title}>
      <div className="request-top">
        <span className="request-icon">
          <Sign name={icon} />
        </span>
        <div>
          <Title as="h2" className="hd is-card" mb="0">
            {title}
          </Title>
          <Paragraph className="is-quiet is-small">
            {askOf(ask)!.name}. {sent}
          </Paragraph>
        </div>
        <Button
          ref={buttonRef}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          <Icon name="comment" variant="regular" />
          <Span>Add a note</Span>
        </Button>
      </div>
      <Steps
        className="request-steps"
        aria-label={`Where it has got to: ${STAGES[stage]}`}
        color="primary"
        size="small"
        value={stage}
        animated={false}
        rounded
        items={STAGES.map(label => ({ label }))}
      />
      <p className="note is-plain">{word}</p>
      {more && <p className="request-note">{more}</p>}
      {notes.map((text, index) => (
        <p key={index} className="request-note">
          <b>You:</b> {text}
        </p>
      ))}
      {isOpen && (
        <form onSubmit={save} className="inline-form">
          <Input
            ref={boxRef}
            aria-label={`A note on ${title}`}
            placeholder="A note for whoever has it"
            value={note}
            onChange={event => setNote(event.target.value)}
          />
          <Button type="submit">Add it</Button>
        </form>
      )}
    </Card>
  );
}

const schema = z.object({
  ask: z.enum(['it', 'people', 'dispatch', 'pay']),
  what: z.string().trim().min(1, 'Say what you need, in a few words'),
  more: z.string().trim(),
});

function NewRequest({
  ask = 'it',
  what = '',
  onSent,
}: {
  ask?: AskId;
  what?: string;
  onSent: (id: string) => void;
}) {
  const form = useForm({ schema, defaultValues: { ask, what, more: '' } });
  const now = useWatch({ control: form.control });
  const to = askOf(now.ask)!;
  const known = KNOWN.find(
    each => each.ask === now.ask && each.word.test(now.what ?? '')
  );
  const choice = form.register('ask');
  return (
    <Card aria-label="New request">
      <Heading>New request</Heading>
      <Form
        form={form}
        onSubmit={values =>
          onSent(sendRequest(values.ask, values.what, values.more))
        }
        className="pile"
      >
        <fieldset className="choices">
          <legend className="label">Who is it for?</legend>
          <div className="choice-grid">
            {ASKS.map(({ id, name, icon }) => (
              <RadioCard
                key={id}
                {...choice}
                value={id}
                hasIndicator={false}
                title={
                  <>
                    <Sign name={icon} />
                    {name}
                  </>
                }
              />
            ))}
          </div>
        </fieldset>
        <Input
          id="request-what"
          bind={form.field('what')}
          label="What do you need?"
          required
        />
        <TextArea
          bind={form.field('more')}
          label={
            <>
              Anything else? <Span className="is-optional">Optional</Span>
            </>
          }
          rows={3}
          placeholder={to.example}
        />
        <div aria-live="polite">
          {known && (
            <p className="note is-good has-icon">
              <Icon name="circle-info" />
              <span>
                {known.text} <b>{known.good}</b>
              </span>
            </p>
          )}
        </div>
        <FormSubmit color="primary" isFullwidth>
          <Icon name="paper-plane" variant="regular" />
          <Span>
            Send to {to.name === 'People team' ? 'the people team' : to.name}
          </Span>
        </FormSubmit>
      </Form>
    </Card>
  );
}
