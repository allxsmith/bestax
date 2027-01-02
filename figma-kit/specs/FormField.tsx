import { useForm, Form, FormSubmit, FormField } from '@allxsmith/bestax-forms';
import {
  Field,
  Input,
  Paragraph,
  Rate,
  SegmentedControl,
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
const Segment = SegmentedControl.Segment;
const booking = z.object({
  view: z.enum(['garden', 'sea'], 'Pick a view'),
  name: z.string(),
});
function View({ invalid, full }: { invalid?: boolean; full?: boolean }) {
  const form = useForm({
    schema: booking,
    defaultValues: { view: invalid ? undefined : 'sea', name: 'Mina Okafor' },
  });
  const view = (
    <FormField
      name="view"
      control={form.control}
      render={({ field: { value, onChange, onBlur, ref, message } }) => (
        <div data-field>
          <div data-kit-name="children">
            <SegmentedControl
              ref={ref}
              aria-label="View"
              aria-describedby={message ? 'view-error' : undefined}
              value={value ?? null}
              onChange={onChange}
              onBlur={onBlur}
            >
              <Segment value="garden">Garden</Segment>
              <Segment value="sea">Sea</Segment>
            </SegmentedControl>
          </div>
          {message && (
            <Paragraph id="view-error" textColor="danger">
              {message}
            </Paragraph>
          )}
        </div>
      )}
    />
  );
  return (
    <Form form={form} aria-label="Room" onSubmit={() => {}}>
      {full && <Bound as={Input} form={form} name="name" label="Name" />}
      {full ? <Field label="View">{view}</Field> : view}
      {(full || invalid) && (
        <FormSubmit
          color="primary"
          style={full ? undefined : { display: 'none' }}
        >
          Book
        </FormSubmit>
      )}
    </Form>
  );
}
function Review() {
  const form = useForm({
    defaultValues: { stars: 4, title: 'Quiet and close to the station' },
  });
  return (
    <Form form={form} aria-label="Review" onSubmit={() => {}}>
      <Field label="Your rating">
        <FormField
          name="stars"
          control={form.control}
          render={({ field: { value, onChange } }) => (
            <div data-field>
              <div data-kit-name="children">
                <Rate
                  aria-label="Your rating"
                  value={value}
                  onChange={onChange}
                />
              </div>
            </div>
          )}
        />
      </Field>
      <Bound as={Input} form={form} name="title" label="Title" />
      <FormSubmit color="primary">Post review</FormSubmit>
    </Form>
  );
}
export default kit({
  name: 'FormField',
  group: 'Forms',
  sets: [
    {
      name: 'Forms/FormField',
      code: (_v, p) => {
        p.none('children');
        return <FormField name="view" render={() => <></>} />;
      },
      of: FormField,
      at: '[data-field]',
      description:
        'A control with no error text of its own, and its error under it. Put the control in the `children` slot.',
      axes: { invalid: [false, true] },
      width: 300,
      render: v => <View invalid={v.invalid === 'true'} />,
      root: h => h.querySelector('[data-field]'),
      act: async (h, v) => {
        if (v.invalid === 'true') await send(h);
      },
      toVariant: (_, el) => ({
        invalid: String(!!el.querySelector(':scope > [id$=-error]')),
      }),
      slots: { children: ':scope > [data-kit-name=children]' },
    },
  ],
  examples: [
    {
      title: 'A segmented control',
      note: 'It has a value but no error text of its own, so the field draws one under it.',
      render: () => <View invalid full />,
      act: send,
    },
    {
      title: 'A rating',
      note: 'Nothing is wrong here, so there is no line under the stars.',
      render: () => <Review />,
    },
  ],
  docs: {
    summary:
      "Ties a control that the form doesn't know to one of its fields, and shows that field's error.",
    anatomy: [
      [
        'control',
        'Any control that holds a value, such as a SegmentedControl or a Rate.',
      ],
      [
        'error',
        'A line of danger text under it, only while the field is wrong.',
      ],
    ],
    usage: [
      "Most controls don't need it. Input, Select, TextArea, the pickers and the others show their own error, so place them in the form as they are.",
      'Use it for a control with no message of its own. Put the control in the `children` slot and turn on `invalid` for the error. The text of the error is on the nested Paragraph.',
      'In code the component draws nothing itself. What is in the slot and under it comes from `render`.',
    ],
    dos: [
      'Put a label above it that looks like the labels of the other fields.',
      'Keep the error to one short line.',
    ],
    donts: [
      "Don't wrap an Input in it. Use the input's own message.",
      "Don't rely on red alone. Say what is wrong.",
    ],
    states: [
      "`invalid` is a name of this kit. In code it follows from the form's check.",
    ],
    a11y: [
      'The error belongs to the control, so a screen reader reads it after the label.',
      'The control is marked invalid only while it has an error.',
      'After a failed send the form can move focus to the control inside.',
    ],
  },
});
