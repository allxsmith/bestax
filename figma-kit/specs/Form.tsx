import { useForm, Form, FormField, FormSubmit } from '@allxsmith/bestax-forms';
import {
  Checkbox,
  DateInput,
  Field,
  Fieldset,
  Input,
  Notification,
  Numberinput,
  Radio,
  Radios,
  Select,
  Switch,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { kit } from 'kit';
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Sends the form, so the errors, the loading button or the answer show. */
const send = async (h: Element) => {
  h.querySelector<HTMLElement>('button[type=submit]')!.click();
  await wait(250);
  (document.activeElement as HTMLElement | null)?.blur();
};
/** A field as `bind` draws it, with its value, color and message as plain props, which is what the kit reads. */
const Bound = ({ as: C, form, name, help, ...p }: any) => (
  <FormField
    name={name}
    control={form.control}
    render={({ field: { message, ...field } }: any) => (
      <C {...p} {...field} message={message ?? help} />
    )}
  />
);
const never = () => new Promise<void>(() => {});
const signup = z.object({
  name: z.string().min(1, 'Enter your name'),
  email: z.email('Enter an email address'),
});
function Signup({ state }: { state?: string }) {
  const form = useForm({
    schema: signup,
    defaultValues:
      state === 'default' || state === 'invalid'
        ? { name: '', email: '' }
        : { name: 'Mina Okafor', email: 'mina@example.com' },
  });
  const error = form.formState.errors.root?.server,
    saved = form.formState.isSubmitSuccessful && state === 'saved';
  return (
    <Form
      form={form}
      aria-label="Sign up"
      onSubmit={async () => {
        if (state === 'submitting') await never();
        if (state === 'failed')
          form.setError('root.server', {
            message: 'That address already has an account.',
          });
      }}
    >
      {error && (
        <Notification color="danger" role="alert">
          {error.message}
        </Notification>
      )}
      <Bound as={Input} form={form} name="name" label="Name" />
      <Bound
        as={Input}
        form={form}
        name="email"
        label="Email"
        type="email"
        help="We only use it to sign you in."
      />
      <FormSubmit color="primary">Sign up</FormSubmit>
      {saved && (
        <Notification color="success" mt="4" role="status">
          Check your email to finish signing up.
        </Notification>
      )}
    </Form>
  );
}
const order = z.object({
  product: z.string().min(1, 'Pick a product'),
  quantity: z.number(),
  notes: z.string(),
  terms: z.boolean().refine(v => v, 'Accept the terms to order'),
});
function Order() {
  const form = useForm({
    schema: order,
    defaultValues: { product: '', quantity: 2, notes: '', terms: false },
  });
  return (
    <Form form={form} aria-label="Order" onSubmit={never}>
      <Bound as={Select} form={form} name="product" label="Product">
        <option value="">Choose one</option>
        <option value="notebook">Notebook</option>
      </Bound>
      <Numberinput label="Quantity" bind={form.field('quantity')} />
      <TextArea
        label="Notes"
        rows={2}
        message="Anything we should know about the delivery."
        bind={form.field('notes')}
      />
      <Field>
        <Checkbox bind={form.field('terms')}>I accept the terms</Checkbox>
      </Field>
      <FormSubmit color="primary">Place order</FormSubmit>
    </Form>
  );
}
function Booking() {
  const form = useForm({
    defaultValues: {
      arrival: new Date(2026, 11, 21),
      nights: 3,
      guests: '2',
      bed: 'double',
      breakfast: true,
    },
  });
  return (
    <Form form={form} aria-label="Book a room" onSubmit={never}>
      <Fieldset legend="Your stay">
        <Bound as={DateInput} form={form} name="arrival" label="Arrival" />
        <Numberinput label="Nights" bind={form.field('nights')} />
        <Select label="Guests" bind={form.field('guests')}>
          <option value="1">1 guest</option>
          <option value="2">2 guests</option>
        </Select>
        <Radios label="Bed" bind={form.field('bed')}>
          <Radio value="double">Double</Radio>
          <Radio value="twin">Twin</Radio>
        </Radios>
        <Switch bind={form.field('breakfast')} color="primary">
          Add breakfast
        </Switch>
      </Fieldset>
      <FormSubmit color="primary">Book the room</FormSubmit>
    </Form>
  );
}
// The fields and the button get a box of their own, so they can be a slot.
const held = (el: Element) => {
  const old = el.querySelector(':scope > [data-kit-name=children]');
  if (old) return old;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  d.append(...el.children);
  el.append(d);
  return d;
};
const stateOf = (el: Element) =>
  el.querySelector('button[aria-busy=true]')
    ? 'submitting'
    : el.querySelector('.notification.is-danger')
      ? 'failed'
      : el.querySelector('.notification.is-success')
        ? 'saved'
        : el.querySelector('.help.is-danger')
          ? 'invalid'
          : 'default';
export default kit({
  name: 'Form',
  group: 'Forms',
  sets: [
    {
      name: 'Forms/Form',
      code: (_v, p) => (
        <Form form={(() => {}) as any} onSubmit={() => {}}>
          {p.slot('children')}
        </Form>
      ),
      of: Form,
      description:
        'A whole form: its fields, its submit button and what it says after sending. Put any fields in the `children` slot. The form itself draws nothing of its own.',
      axes: { state: ['default', 'invalid', 'submitting', 'failed', 'saved'] },
      width: 360,
      render: v => <Signup state={v.state} />,
      act: async (h, v) => {
        if (v.state !== 'default') await send(h);
      },
      toVariant: (_, el) => ({ state: stateOf(el) }),
      slots: { children: held },
    },
  ],
  examples: [
    {
      title: 'Sign up',
      note: 'Each field has its label above and its help text below.',
      render: () => <Signup state="default" />,
    },
    {
      title: 'After a failed send',
      note: 'The errors take the place of the help text, and focus moves to the first field with one.',
      render: () => <Signup state="invalid" />,
      act: send,
    },
    {
      title: 'Order',
      note: 'A select, a number, several lines of text and a checkbox in one form.',
      render: () => <Order />,
    },
    {
      title: 'Order with errors',
      note: 'Only the fields that are wrong turn red.',
      render: () => <Order />,
      act: send,
    },
    {
      title: 'Booking',
      note: 'A Fieldset groups the questions that belong together.',
      render: () => <Booking />,
    },
    {
      title: 'Sending',
      note: "The button loads until the answer comes. It keeps its width and can't be pressed twice.",
      render: () => <Signup state="submitting" />,
      act: send,
    },
    {
      title: 'Turned down by the server',
      note: 'An error about the whole form goes above the fields.',
      render: () => <Signup state="failed" />,
      act: send,
    },
    { title: 'Sent', render: () => <Signup state="saved" />, act: send },
  ],
  docs: {
    summary: 'A whole form that checks its fields before it sends them.',
    anatomy: [
      ['fields', 'Any controls from the Form group, each with its label.'],
      ['help text', 'A line under a field. An error takes its place.'],
      [
        'submit button',
        'A FormSubmit, which is a Button that loads while the form sends.',
      ],
      [
        'form message',
        'A Notification above the fields for an error, or below the button for a success.',
      ],
    ],
    usage: [
      'Put the fields and the button in the `children` slot, in one column.',
      "Bulma leaves 12 px between two fields. Turn a field's label and message on and off on the field itself.",
      'For a field with an error, set its `color` and its message color to danger and type the error as its message.',
      'Put a lone Checkbox or Switch in a Field, so there is room between it and the button.',
      'Errors show when people press the button. After that each one goes away as they fix it.',
      "The form's states are names of this kit. In code they follow from what the form is doing.",
    ],
    dos: [
      'Say how to fix it in an error, such as "Enter an email address".',
      'Name the button after what it does, such as Place order.',
      'Keep the submit button on, so people can press it to see what is missing.',
    ],
    donts: [
      "Don't show errors before people have had a chance to answer.",
      "Don't use the placeholder as the label. It goes away when people type.",
    ],
    states: [
      'invalid is after a send that found errors, and submitting is while the answer is on its way.',
      'failed is an error from the server about the whole form. saved is after it worked.',
    ],
    a11y: [
      'It is a real form, so Enter in a field sends it. Give it a name when a page has more than one.',
      'After a failed send, focus moves to the first field with an error.',
      'Each error is read out with its field, and the field is marked invalid, so red is never the only sign.',
      'A message about the whole form is announced when it appears.',
      'While the form sends, the button is marked busy and keeps focus.',
    ],
  },
});
