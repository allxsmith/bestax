import { TextArea } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
import { typed, words } from './_field';
const size = (x: string) => (x === 'normal' ? undefined : (x as 'small'));
export default kit({
  name: 'TextArea',
  group: 'Form',
  sets: [
    {
      name: 'Form/TextArea',
      code: (v, p) =>
        v.state === 'filled' || v.state === 'readOnly'
          ? { placeholder: undefined, defaultValue: p.text('value') }
          : { placeholder: p.text('placeholder') },
      of: TextArea,
      at: '.control, .textarea',
      description:
        'Several lines of text. Resize the instance to set its height, the way `rows` does in code.',
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
        state: [
          'default',
          'hovered',
          'focused',
          'disabled',
          'readOnly',
          'loading',
          'filled',
        ],
      },
      width: 320,
      root: h => h.querySelector('.control'),
      // the text area follows the height of its control, so an instance can be resized both ways
      act: h => {
        const c = h.querySelector<HTMLElement>('.control')!,
          t = c.querySelector('textarea')!;
        c.style.height = `${c.offsetHeight}px`;
        t.style.cssText +=
          ';position:absolute;inset:0;width:100%;height:100%;min-height:0';
        t.dataset.kitPin = 'STRETCH STRETCH';
      },
      render: v => (
        <TextArea
          aria-label="Text area"
          rows={4}
          color={val(v.color)}
          size={size(v.size)}
          controlSize={size(v.size)}
          isHovered={v.state === 'hovered'}
          isFocused={v.state === 'focused'}
          disabled={v.state === 'disabled'}
          readOnly={v.state === 'readOnly'}
          isLoading={v.state === 'loading'}
          placeholder="Write a message"
          defaultValue={
            v.state === 'filled' || v.state === 'readOnly'
              ? 'The parcel came today, but the lid is cracked. Could you send a new one?'
              : undefined
          }
        />
      ),
      text: words((el, i) => i.readOnly || typed(el, i)),
      toVariant: (p, el) => ({
        state: p.disabled
          ? 'disabled'
          : p.isLoading || el.matches('.is-loading')
            ? 'loading'
            : p.isFocused
              ? 'focused'
              : p.isHovered
                ? 'hovered'
                : p.readOnly
                  ? 'readOnly'
                  : p.value || p.defaultValue
                    ? 'filled'
                    : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'With a label and help',
      render: () => (
        <TextArea
          label="About you"
          rows={4}
          placeholder="What do you work on?"
          message="Shown on your profile. 200 characters at most."
        />
      ),
    },
    {
      title: 'With an error',
      note: 'The color and the message say the same thing, so nobody has to rely on red alone.',
      render: () => (
        <TextArea
          label="Reason for the refund"
          rows={4}
          color="danger"
          defaultValue="Wrong size"
          message="Tell us a little more, at least 20 characters."
          messageColor="danger"
        />
      ),
    },
  ],
  docs: {
    summary:
      'Takes more than one line of text: a comment, a description, a note.',
    anatomy: [
      [
        'textarea',
        'The box. Its border, padding and corner radius match Input.',
      ],
      [
        'placeholder',
        'A short hint, or the text someone typed in the filled and readOnly states.',
      ],
      [
        'resize handle',
        'The browser draws it in the bottom corner. It is left out here.',
      ],
    ],
    usage: [
      'Set the height of the instance to the amount of text you expect. In code that is `rows`.',
      'In the filled state, type the value into the `placeholder` property.',
      'For a label and help text, put it in a Field.',
      '`hasAutoSize` grows with the text. Show it at the height it has with the content you drew.',
      '`hasFixedSize` takes the resize handle away.',
    ],
    dos: [
      'Give the box the height of a typical answer.',
      'Say in the help text when there is a limit.',
    ],
    donts: [
      "Don't use it for one short value. Use Input.",
      "Don't put the only instructions in the placeholder. It goes away as soon as someone types.",
    ],
    states: [
      'hovered and focused are the `isHovered` and `isFocused` props, disabled is `disabled`, readOnly is the prop of that name and loading is `isLoading`.',
      'filled is not a prop. It shows the color of typed text.',
    ],
    a11y: [
      'Always give it a label, with its own `label` or the one of its Field.',
      'The help text is read when the text area takes focus.',
      'With a `message`, `color="danger"` also marks it invalid for screen readers. A red border alone says nothing to them.',
    ],
    props: [
      'label',
      'message',
      'messageColor',
      'isLoading',
      'horizontal',
      'TextAreaBase.color',
      'TextAreaBase.size',
      'TextAreaBase.isRounded',
      'TextAreaBase.isHovered',
      'TextAreaBase.isFocused',
      'TextAreaBase.disabled',
      'TextAreaBase.readOnly',
      'TextAreaBase.rows',
      'TextAreaBase.hasFixedSize',
      'TextAreaBase.hasAutoSize',
    ],
  },
});
