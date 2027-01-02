import { Fieldset, Input, Select, Checkbox } from '@allxsmith/bestax-bulma';
import { kit, COLORS } from 'kit';
/** What the fieldset holds between its legend and its message, in one box. */
const held = (el: Element) => {
  const old = el.querySelector(':scope > [data-kit-name="children"]');
  if (old) return old;
  const ks = [...el.children].filter(
    c => !c.matches('.fieldset-legend, .help')
  );
  if (!ks.length) return null;
  const d = document.createElement('div');
  d.dataset.kitName = 'children';
  d.style.marginBottom = getComputedStyle(ks[ks.length - 1]).marginBottom;
  ks[0].before(d);
  d.append(...ks);
  return d;
};
const colorOf = (el?: Element | null) =>
  COLORS.find(c => el?.classList.contains('is-' + c)) ?? 'default';
/** The browser starts a fieldset's border at the middle of its legend. Here the same picture is made of plain boxes. */
const Look = ({
  variant,
  legend,
  color,
}: {
  variant: string;
  legend: boolean;
  color: string;
}) => {
  const box = variant !== 'unstyled',
    bg = `var(--bulma-${variant === 'filled' ? 'background' : 'scheme-main'})`;
  return (
    <div
      style={{
        position: 'relative',
        padding: box ? `${legend ? 0 : 13}px 21px 21px` : 0,
      }}
    >
      {box && (
        <div
          data-kit-name="box"
          style={{
            position: 'absolute',
            top: legend ? 11.5 : 0,
            right: 0,
            bottom: 0,
            left: 0,
            background: bg,
            border: '1px solid var(--bulma-border)',
            borderRadius: 'var(--bulma-radius-large)',
          }}
        />
      )}
      {legend && (
        <div
          data-kit-name="legend"
          data-kit-keep="most-width"
          style={{
            position: 'relative',
            zIndex: 1,
            width: 'fit-content',
            padding: box ? '0 8px' : 0,
            marginBottom: box ? 12.5 : 8,
            color: 'var(--bulma-text-strong)',
            fontWeight: 600,
          }}
        >
          {box && (
            <span
              data-kit-name="gap"
              style={{
                position: 'absolute',
                zIndex: -1,
                left: 0,
                right: 0,
                top: 11,
                height: 2,
                background: bg,
              }}
            />
          )}
          <span
            data-kit-name="legend-text"
            data-kit-fill=""
            style={{ display: 'block' }}
          >
            Contact
          </span>
        </div>
      )}
      <div
        data-kit-name="children"
        style={{ position: 'relative', marginBottom: 12 }}
      >
        <Input label="Phone" placeholder="902 555 0142" />
        <Input label="Email" placeholder="you@example.com" />
      </div>
      <p
        className={'help' + (color === 'default' ? '' : ' is-' + color)}
        style={{ position: 'relative' }}
      >
        Fill in at least one of them.
      </p>
    </div>
  );
};
export default kit({
  name: 'Fieldset',
  group: 'Form',
  sets: [
    {
      name: 'Form/Fieldset',
      code: (v, p) => (
        <Fieldset
          variant={v.variant as 'filled'}
          legend={v.hasLegend === 'true' ? p.text('legend') : undefined}
          message={p.on('hasMessage') ? p.text('message') : undefined}
          messageColor={
            p.on('hasMessage') && v.messageColor !== 'default'
              ? (v.messageColor as 'danger')
              : undefined
          }
        >
          {p.slot('children')}
        </Fieldset>
      ),
      of: Fieldset,
      description: 'Groups a section of a form under a legend.',
      axes: {
        variant: ['default', 'filled', 'unstyled'],
        hasLegend: ['true', 'false'],
        messageColor: ['default', ...COLORS],
      },
      width: 320,
      render: v => (
        <Look
          variant={v.variant}
          legend={v.hasLegend === 'true'}
          color={v.messageColor}
        />
      ),
      text: {
        legend: (e: Element) =>
          e.querySelector(
            ':scope > .fieldset-legend, :scope > [data-kit-name=legend] > [data-kit-name=legend-text]'
          ),
        message: ':scope > .help',
      },
      show: { hasMessage: ':scope > .help' },
      slots: { children: held },
      toVariant: (p, el) => ({
        variant: p.variant ?? 'default',
        hasLegend: String(!!p.legend),
        messageColor: colorOf(el.querySelector(':scope > .help')),
      }),
    },
  ],
  examples: [
    {
      title: 'Shipping address',
      render: () => (
        <Fieldset legend="Shipping address">
          <Input label="Street" defaultValue="12 Alder Lane" />
          <Input label="City" defaultValue="Halifax" />
        </Fieldset>
      ),
    },
    {
      title: 'Filled, with a message',
      render: () => (
        <Fieldset
          variant="filled"
          legend="Contact"
          message="Fill in the phone number or the email."
          messageColor="info"
        >
          <Input label="Phone" />
          <Input label="Email" placeholder="you@example.com" />
        </Fieldset>
      ),
    },
    {
      title: 'A group that is switched off',
      note: 'Set the controls inside to disabled. The legend keeps its color.',
      render: () => (
        <Fieldset legend="Billing address" disabled>
          <Input label="Street" disabled />
          <Select label="Country" disabled>
            <option>Canada</option>
          </Select>
        </Fieldset>
      ),
    },
  ],
  docs: {
    summary:
      'Puts a border and a title round the questions of a form that belong together.',
    anatomy: [
      [
        'legend',
        'The title, set into the top edge. Turn it off with the `hasLegend` variant.',
      ],
      [
        'box',
        'The border and the fill. They follow the height of the content.',
      ],
      ['children', 'The slot for fields.'],
      ['message', 'Help or error text for the whole group.'],
    ],
    usage: [
      'default has a border, filled a gray background as well, and unstyled neither of them.',
      'Drop fields into the slot. They stack with the usual gap.',
      'Use Field for one control with its label. Use Fieldset for several fields.',
    ],
    dos: [
      'Keep the legend to a few words that fit every question in the group.',
      'Use one style of fieldset in a form.',
    ],
    donts: [
      "Don't put a fieldset round a single field.",
      "Don't nest more than one fieldset in another.",
    ],
    states: [
      '`disabled` in code turns off every control inside it. In a design, set those controls to disabled. The legend keeps its color.',
      'For an error that concerns the whole group, set `messageColor` to danger.',
    ],
    a11y: [
      'It is a native fieldset, so a screen reader says the legend when someone enters the group.',
      'The message is read after the legend.',
      'A control in the legend, such as a checkbox that turns the group on, stays usable while the group is disabled.',
    ],
    props: [
      'legend',
      'variant',
      'message',
      'messageColor',
      'disabled',
      'children',
    ],
  },
});
