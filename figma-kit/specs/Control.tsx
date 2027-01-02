import { Control, Input, Field, Button, Select } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const held = (el: Element) => {
  const old = el.querySelector(':scope > [data-kit-name="children"]');
  if (old) return old;
  const ks = [...el.children].filter(c => !c.matches('.icon'));
  if (!ks.length) return null;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  ks[0].before(d);
  d.append(...ks);
  return d;
};
const sz = (x: string) => (x === 'normal' ? undefined : (x as 'small'));
export default kit({
  name: 'Control',
  group: 'Form',
  sets: [
    {
      name: 'Form/Control',
      code: (v, p) => (
        <Control
          size={sz(v.size)}
          hasIconsLeft={v.hasIconsLeft === 'true'}
          hasIconsRight={v.hasIconsRight === 'true'}
          isLoading={v.isLoading === 'true'}
        >
          {p.slot('children')}
        </Control>
      ),
      of: Control,
      when: p =>
        p.isLoading &&
        !p.iconLeft &&
        !p.iconRight &&
        !p.iconLeftName &&
        !p.iconRightName,
      description:
        'The wrapper around one form control: it holds the icons and the loading spinner.',
      axes: {
        size: ['normal', 'small', 'medium', 'large'],
        hasIconsLeft: ['false', 'true'],
        hasIconsRight: ['false', 'true'],
        isLoading: ['false', 'true'],
      },
      width: 280,
      // the icons are the ones of the Input inside, so the text makes room for them
      render: v => (
        <div
          className={[
            'control',
            v.isLoading === 'true' && 'is-loading',
            v.size !== 'normal' && 'is-' + v.size,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <div data-kit-name="children">
            <Input
              aria-label="Control"
              size={sz(v.size)}
              placeholder="you@example.com"
              {...(v.hasIconsLeft === 'true'
                ? { iconLeftName: 'envelope', iconLeftSize: sz(v.size) }
                : {})}
              {...(v.hasIconsRight === 'true'
                ? { iconRightName: 'check', iconRightSize: sz(v.size) }
                : {})}
            />
          </div>
        </div>
      ),
      slots: { children: held },
    },
  ],
  examples: [
    {
      title: 'Icons',
      render: () => (
        <Input
          iconLeftName="envelope"
          iconRightName="check"
          defaultValue="dana@example.com"
        />
      ),
    },
    {
      title: 'Loading',
      note: 'The spinner shows that the value is being checked. The field stays usable.',
      render: () => (
        <Control isLoading>
          <Input defaultValue="riverside-studio" />
        </Control>
      ),
    },
    {
      title: 'Expanded in a row',
      note: '`isExpanded` lets one control take the space that is left.',
      render: () => (
        <Field grouped>
          <Input isExpanded placeholder="Find a project" />
          <Control>
            <Button color="link">Search</Button>
          </Control>
        </Field>
      ),
    },
  ],
  docs: {
    summary:
      'Wraps one form control and adds icons, a loading spinner and a way to take up the free space of a row.',
    anatomy: [
      ['children', 'The slot for the control.'],
      [
        'icon',
        'Left, right or both. They sit on top of the control, which makes room for them.',
      ],
      ['spinner', 'Shown on the right while `isLoading` is on.'],
    ],
    usage: [
      'Input, Select, TextArea and the others draw their own Control in code, so you rarely place one by hand.',
      'Turn on `hasIconsLeft` or `hasIconsRight`, then swap the icon on the Input inside. In code these are `iconLeftName` and `iconRightName`.',
      'Match `size` to the size of the control inside, so the spinner fits.',
      'For `isExpanded`, set the instance to fill its row.',
    ],
    dos: [
      'Use the left icon for what the field is about, and the right one for its state.',
    ],
    donts: [
      "Don't show the right icon and the spinner together. They take the same place.",
      "Don't put more than one control in it. Use Field with `grouped` or `hasAddons`.",
    ],
    states: [
      '`loading` is the `isLoading` prop.',
      '`hovered`, `focused` and `disabled` belong to the control inside. The icons darken with it.',
    ],
    a11y: [
      'It is layout only. The label comes from Field.',
      'The icons are decoration. If one carries meaning, say it in the help text too.',
    ],
    props: [
      'hasIconsLeft',
      'hasIconsRight',
      'iconLeftName',
      'iconRightName',
      'isLoading',
      'isExpanded',
      'size',
      'as',
    ],
  },
});
