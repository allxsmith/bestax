import { useForm, Form, FormField, FormSubmit } from '@allxsmith/bestax-forms';
import { Button, Buttons, Input, Modal } from '@allxsmith/bestax-bulma';
import { kit, val, state, COLORS } from 'kit';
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
function One({ v }: { v: Record<string, string> }) {
  const form = useForm({ defaultValues: { title: '' } });
  return (
    <Form
      form={form}
      aria-label="Rename"
      style={{ display: 'inline-block' }}
      onSubmit={never}
    >
      <FormSubmit
        color={val(v.color) as 'primary'}
        size={v.size === 'normal' ? undefined : (v.size as 'small')}
        {...(v.state === 'submitting' ? {} : state(v.state))}
      >
        Save
      </FormSubmit>
    </Form>
  );
}
function Rename({ cancel }: { cancel?: boolean }) {
  const form = useForm({ defaultValues: { title: 'Quarterly report' } });
  return (
    <Form form={form} aria-label="Rename" onSubmit={never}>
      <Bound as={Input} form={form} name="title" label="Title" />
      {cancel ? (
        <Buttons>
          <FormSubmit color="primary">Save</FormSubmit>
          <Button>Cancel</Button>
        </Buttons>
      ) : (
        <FormSubmit color="primary">Save</FormSubmit>
      )}
    </Form>
  );
}
function Outside() {
  const form = useForm({ defaultValues: { title: 'Quarterly report' } });
  return (
    <div
      style={{ position: 'relative', height: 420, transform: 'translate(0,0)' }}
    >
      <Modal
        active
        type="card"
        lockScroll={false}
        onClose={() => {}}
        modalCardTitle="Rename the report"
        modalCardFoot={
          <Buttons>
            <FormSubmit color="primary" control={form.control} form="rename">
              Save
            </FormSubmit>
            <Button>Cancel</Button>
          </Buttons>
        }
      >
        <Form form={form} id="rename" aria-label="Rename" onSubmit={never}>
          <Bound as={Input} form={form} name="title" label="Title" />
        </Form>
      </Modal>
    </div>
  );
}
export default kit({
  name: 'FormSubmit',
  group: 'Forms',
  sets: [
    {
      name: 'Forms/FormSubmit',
      code: v => (
        <FormSubmit
          color={val(v.color) as 'primary'}
          size={v.size as 'small'}
          {...(v.state === 'submitting' ? {} : state(v.state))}
        >
          Save
        </FormSubmit>
      ),
      of: FormSubmit,
      when: () => false,
      description:
        'The button that sends a form. It is a Button, so its text, icons and looks are on the nested Elements/Button.',
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
        state: [
          'default',
          'hovered',
          'focused',
          'active',
          'disabled',
          'submitting',
        ],
      },
      cols: 'state',
      render: v => <One v={v} />,
      root: h => h.querySelector('form'),
      act: async (h, v) => {
        if (v.state === 'submitting') await send(h);
      },
    },
  ],
  examples: [
    { title: 'At the end of a form', render: () => <Rename /> },
    {
      title: 'While it sends',
      note: 'The button loads until the answer comes, and keeps its width.',
      render: () => <Rename />,
      act: send,
    },
    {
      title: 'With a way out',
      note: 'The submit button comes first, in the primary color.',
      render: () => <Rename cancel />,
    },
    {
      title: 'In the footer of a dialog',
      width: 900,
      note: "The button can sit outside its form. In code it takes the form's `control` and id.",
      render: () => <Outside />,
    },
  ],
  docs: {
    summary: 'The button that sends a form, and shows that it is working.',
    anatomy: [
      [
        'button',
        'An instance of Elements/Button. Its text and icons are properties of that button.',
      ],
    ],
    usage: [
      'Use it once in each form, after the last field.',
      'For a button as wide as the form, make the copy as wide and set the Elements/Button in it to fill.',
      'For text, icons and other looks such as `isLight`, change the nested Elements/Button. In the examples the button is that Button itself.',
      "For a wait of your own, such as loading the form's values, `isLoading` in code looks the same as submitting.",
    ],
    dos: [
      'Use a verb that says what happens, such as Save or Place order.',
      'Keep the text the same while it loads.',
    ],
    donts: [
      "Don't turn it off while the form has errors. Pressing it is how people find them.",
      "Don't put two submit buttons in one form.",
    ],
    states: [
      'submitting is the loading look of Button. In code it has no prop and follows the form.',
    ],
    a11y: [
      'It is a real submit button, so Enter in any field of the form presses it.',
      'While the form sends, it is marked busy and drops clicks, but it keeps focus.',
      "Going back to normal isn't announced. Show the result in a message that is.",
    ],
  },
});
