import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Input,
  Paragraph,
  Select,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { useTitle } from '../composites/hooks';
import { Problems } from '../composites/Problems';
import { useListed } from '../composites/useListed';
import { useSent } from '../composites/useSent';
import { PLANS, priceOf, type Billing, type Plan } from '../data/plans';
import { SECTIONS } from '../data/paper';

const schema = z.object({
  name: z.string().trim().min(1, 'Add your name'),
  // Trimmed first, since a phone can fill in an address with a space after it.
  email: z
    .string()
    .trim()
    .pipe(z.email('Add an email like casey@wrenmouth.example')),
  first: z.string(),
  letter: z.boolean(),
});
type Joined = z.output<typeof schema>;
const FIELDS = ['name', 'email'] as const;

function JoinForm({ plan, billing }: { plan: Plan; billing: Billing }) {
  const form = useForm({
    schema,
    defaultValues: { name: '', email: '', first: 'town', letter: true },
    // The list of what to fix takes the focus, not the first field.
    shouldFocusError: false,
  });
  const { errors, submitCount } = form.formState;
  const [joined, setJoined] = useState<Joined | null>(null);
  const { problemsRef, thanksRef } = useSent(submitCount, Boolean(joined));
  const listed = useListed(
    FIELDS.filter(field => errors[field]),
    submitCount
  );
  const problems = FIELDS.filter(field => listed.includes(field)).flatMap(
    field => {
      const text = errors[field]?.message;
      return text ? [{ field: `join-${field}`, text }] : [];
    }
  );
  const { amount, every } = priceOf(plan, billing);
  const section = SECTIONS.find(each => each.id === joined?.first);
  if (joined)
    return (
      <div ref={thanksRef} tabIndex={-1}>
        <Title as="h1" className="hd is-story" mb="0">
          Welcome to the Bell, {joined.name}
        </Title>
        <Paragraph className="read is-story-dek">
          You’re on {plan.name}.{' '}
          {joined.letter
            ? `The Bell at Seven starts tomorrow, to ${joined.email}.`
            : 'We’ll keep the morning letter to ourselves.'}{' '}
          It’s a demo, so nothing was charged and nothing was sent.
        </Paragraph>
        <Button
          as={Link}
          to={section ? `/sections/${section.id}` : '/'}
          color="primary"
        >
          Start with {section?.name ?? 'the front page'}
        </Button>
      </div>
    );
  return (
    <>
      <Title as="h1" className="hd is-story" mb="0">
        {plan.action}
      </Title>
      <Paragraph className="join-plan">
        <strong>{plan.name}</strong>, {amount} {every}.{' '}
        <Link
          to={billing === 'yearly' ? '/subscribe?bill=yearly' : '/subscribe'}
          className="plain-link"
        >
          Change plan
        </Link>
      </Paragraph>
      <Form form={form} onSubmit={setJoined} className="paper-form">
        <Problems
          ref={problemsRef}
          problems={problems}
          title="You’re nearly in"
        />
        <Input
          id="join-name"
          bind={form.field('name')}
          label="Name"
          autoComplete="name"
          required
        />
        <Input
          id="join-email"
          bind={form.field('email')}
          type="email"
          label="Email"
          autoComplete="email"
          required
        />
        <Select
          bind={form.field('first')}
          label="What do you read first?"
          isFullwidth
        >
          {SECTIONS.map(each => (
            <option key={each.id} value={each.id}>
              {each.name}
            </option>
          ))}
        </Select>
        <Switch bind={form.field('letter')} isRounded color="primary">
          Send me The Bell at Seven
        </Switch>
        <div>
          <FormSubmit color="primary">Join</FormSubmit>
        </div>
        <Paragraph className="is-quiet is-small">
          A demo. No card is asked for and nothing is charged.
        </Paragraph>
      </Form>
    </>
  );
}

/** Joining, on the plan picked on the page before. */
export function Join() {
  useTitle('Join');
  const [params] = useSearchParams();
  const plan =
    PLANS.find(each => each.id === params.get('plan')) ??
    PLANS.find(each => each.isPicked)!;
  return (
    <div className="page-width page-body form-page">
      <JoinForm
        plan={plan}
        billing={params.get('bill') === 'yearly' ? 'yearly' : 'monthly'}
      />
    </div>
  );
}
