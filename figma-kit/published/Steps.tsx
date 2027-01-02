import type { CSSProperties, ReactNode } from 'react';
import { Steps, Icon, Box, Title, Paragraph } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet, type V } from 'kit';
const Step = Steps.Step as any;
const SIZES = ['normal', 'small', 'medium', 'large'] as const;
const M: Record<string, number> = {
  normal: 32,
  small: 24,
  medium: 40,
  large: 48,
};
const F: Record<string, number> = {
  normal: 12,
  small: 10,
  medium: 16,
  large: 20,
};
// The current marker is drawn 10% larger while `animated` is on, which is the default. The kit renders with reduced
// motion, which turns that off, so it is written out here as a size. Widths and type scale together.
const grown = (
  <style>
    {SIZES.map(s => {
      const m = M[s],
        at =
          s === 'normal'
            ? ':not(.is-small):not(.is-medium):not(.is-large)'
            : '.is-' + s;
      return `.steps.is-animated${at} .steps-segment.is-active .steps-marker{width:${m * 1.1}px!important;height:${m * 1.1}px!important;font-size:${F[s] * 1.1}px!important;margin:${-m * 0.05}px auto}.steps.is-animated${at} .is-vertical .steps-segment.is-active .steps-marker{margin:${-m * 0.05}px}`;
    }).join('')}
  </style>
);
const hue = (c?: string) =>
  c && c !== 'default'
    ? `hsl(var(--bulma-${c}-h) var(--bulma-${c}-s) var(--bulma-${c}-l))`
    : 'var(--bulma-steps-default-color)';
const base = 'var(--bulma-steps-default-color)';
const ring = (
  <div
    data-ring=""
    data-kit-name="focus"
    style={{
      position: 'absolute',
      inset: 0,
      outline: '2px solid var(--bulma-link)',
      outlineOffset: 2,
    }}
  />
);
/** The library's own classes around one step, so its CSS sizes and colors it. */
const Wrap = ({
  v,
  vertical,
  side,
  rounded = true,
  children,
}: {
  v: V;
  vertical?: boolean;
  side?: string;
  rounded?: boolean;
  children: ReactNode;
}) => (
  <div
    className={[
      'steps has-marker is-animated',
      rounded && 'is-rounded',
      v.color !== 'default' && 'is-' + v.color,
      v.size && v.size !== 'normal' && 'is-' + v.size,
      vertical && 'is-vertical',
      side && 'has-label-' + side,
    ]
      .filter(Boolean)
      .join(' ')}
  >
    {grown}
    <ul className={'steps-list' + (vertical ? ' is-vertical' : '')}>
      {children}
    </ul>
  </div>
);
const Marker = ({ v, style }: { v: V; style?: CSSProperties }) => (
  <span className="steps-marker" style={style}>
    <span data-num="">{v.state === 'completed' ? '✓' : '2'}</span>
    <Icon name="user" />
  </span>
);
const cls = (v: V) =>
  'steps-segment' + (v.state === 'upcoming' ? '' : ' is-' + v.state);
// The connecting line is one piece in the browser and two halves here, so a step keeps its look at any width.
const half = (k: string, v: V) => (
  <div data-kit-name={k} style={{ flex: '1 1 0', minWidth: 0, height: 3.2 }}>
    <div
      data-line={k}
      data-kit-name="line"
      style={{
        height: 3.2,
        background: (
          k === 'before' ? v.state !== 'upcoming' : v.state === 'completed'
        )
          ? hue(v.color)
          : base,
      }}
    />
  </div>
);
const horizontal = (v: V) => {
  const m = M[v.size ?? 'normal'];
  return (
    <Wrap v={v} rounded={v.rounded !== 'false'}>
      <li className={cls(v)}>
        <div className="steps-link" style={{ position: 'relative' }}>
          <div
            data-kit-name="track"
            style={{
              display: 'flex',
              alignItems: 'center',
              alignSelf: 'stretch',
              height: m,
            }}
          >
            {half('before', v)}
            <Marker
              v={v}
              style={{
                flexShrink: 0,
                margin: `${v.state === 'active' ? -m * 0.05 : 0}px 0`,
              }}
            />
            {half('after', v)}
          </div>
          <div className="steps-content" data-kit-fill="">
            <p className="steps-title">Shipping</p>
          </div>
          {ring}
        </div>
      </li>
    </Wrap>
  );
};
const side = (v: V) => {
  const L = (
    <p
      className="steps-title"
      style={{
        background: 'var(--bulma-steps-label-background)',
        padding: '0.2em',
        whiteSpace: 'nowrap',
        width: 'auto',
      }}
    >
      Shipping
    </p>
  );
  const right = v.labelPosition === 'right';
  const s = v.state === 'active' ? 1.6 : 0;
  const c = (k: string) =>
    (k === 'before' ? v.state !== 'upcoming' : v.state === 'completed')
      ? hue(v.color)
      : base;
  const stub = (k: string) => (
    <div
      data-kit-name="gap"
      style={{ width: 4 - s, height: 3.2, flexShrink: 0 }}
    >
      <div
        data-line={k + '-stub'}
        data-kit-name="line"
        style={{ height: 3.2, background: c(k) }}
      />
    </div>
  );
  const text = (k: string) => (
    <div
      data-kit-name={k}
      style={{
        flex: '1 1 0',
        minWidth: 0,
        display: 'flex',
        alignItems: 'center',
      }}
    >
      {right ? (
        <>
          {stub(k)}
          {L}
          {half(k, v)}
        </>
      ) : (
        <>
          {half(k, v)}
          {L}
          {stub(k)}
        </>
      )}
    </div>
  );
  return (
    <Wrap v={v} side="kit">
      <li className={cls(v)}>
        <div className="steps-link" style={{ position: 'relative' }}>
          <div
            data-kit-name="track"
            style={{
              display: 'flex',
              alignItems: 'center',
              alignSelf: 'stretch',
              height: 32,
            }}
          >
            {right ? half('before', v) : text('before')}
            <Marker v={v} style={{ flexShrink: 0, margin: `${-s}px 0` }} />
            {right ? text('after') : half('after', v)}
          </div>
          {ring}
        </div>
      </li>
    </Wrap>
  );
};
const vertical = (v: V) => {
  const m = M[v.size ?? 'normal'],
    bottom = v.labelPosition === 'bottom',
    left = v.labelPosition === 'left';
  return (
    <Wrap v={v} vertical side={v.labelPosition}>
      <li className={cls(v)} style={{ width: '100%' }}>
        <div
          data-line="after"
          data-kit-name="line"
          style={{
            position: 'absolute',
            top: m,
            bottom: 0,
            width: 3.2,
            height: 'auto',
            background: v.state === 'completed' ? hue(v.color) : base,
            ...(left
              ? { right: m / 2 - 1.6 }
              : { left: bottom ? 'calc(50% - 1.6px)' : m / 2 - 1.6 }),
          }}
        />
        <div className="steps-link" style={{ position: 'relative' }}>
          <div
            data-kit-name="place"
            style={{ position: 'relative', width: m, height: m, flexShrink: 0 }}
          >
            <Marker v={v} style={{ position: 'absolute', left: 0, top: 0 }} />
          </div>
          <div
            className="steps-content"
            {...(bottom
              ? { 'data-kit-fill': '' }
              : { style: { flex: '1 1 0', minWidth: 0 } })}
          >
            <p className="steps-title">Shipping</p>
          </div>
          {ring}
        </div>
      </li>
    </Wrap>
  );
};
const near = (el: Element) => el.closest('.steps')!;
const flat = (el: Element) => !near(el).matches('.is-vertical');
const number = (el: Element) => {
  const n =
    el.querySelector('[data-num]') ??
    (el.querySelector('.steps-marker i')
      ? null
      : el.querySelector('.steps-marker'));
  return n?.textContent?.trim() ? n : null;
};
const text = {
  label: '.steps-title',
  stepNumber: (el: Element) =>
    el.matches('.is-completed') ? null : number(el),
  completedIcon: (el: Element) =>
    el.matches('.is-completed') ? number(el) : null,
};
const marker = {
  hasNumber: number,
  hasIcon: { sel: '.steps-marker .icon', def: false },
};
const focus = { isFocused: { sel: '[data-ring]', def: false } };
const line = (k: 'before' | 'after') => (el: Element) =>
  el.querySelector(`[data-line=${k}]`) ??
  (el.querySelector('[data-line]')
    ? null
    : (k === 'before' ? el.previousElementSibling : el.nextElementSibling)
      ? el
      : null);
const toVariant =
  (...axes: string[]) =>
  (p: any, el: Element) => {
    const c = near(el).classList;
    const v: V = {
      color: COLORS.find(x => c.contains('is-' + x)) ?? 'default',
      size: SIZES.find(x => c.contains('is-' + x)) ?? 'normal',
      rounded: String(c.contains('is-rounded')),
      state: p.isActive ? 'active' : p.isCompleted ? 'completed' : 'upcoming',
      labelPosition:
        ['right', 'left', 'bottom'].find(x => c.contains('has-label-' + x)) ??
        'bottom',
    };
    return Object.fromEntries(axes.map(a => [a, v[a]]));
  };
const seg = (h: HTMLElement) => h.querySelector('.steps-segment');
const colors = ['default', ...COLORS] as const;
const list = (el: Element) => el.querySelector('.steps-list');
const items = [
  { label: 'Account' },
  { label: 'Profile' },
  { label: 'Settings' },
  { label: 'Complete' },
];
/** Which step is active or done comes from the `value` of Steps, and so does its number. */
const coded: KitSet['code'] = (_v, p) => (
  <Step
    label={p.on('hasLabel') ? p.text('label') : undefined}
    icon={p.on('hasIcon') ? <Icon name={p.icon('icon')} /> : undefined}
    completedIcon={p.text('completedIcon', '✓')}
    {...p.none(
      'stepNumber',
      'hasNumber',
      'hasLineBefore',
      'hasLineAfter',
      'isFocused'
    )}
  />
);
export default kit({
  name: 'Steps',
  group: 'Components',
  sets: [
    {
      name: 'Components/Steps/Step',
      code: coded,
      of: Step,
      when: (_p, el) =>
        flat(el) && !/has-label-(left|right)/.test(near(el).className),
      description:
        'One step in a horizontal row, with its label below the marker. Fill the width, and every step takes an equal share.',
      axes: {
        color: colors,
        size: SIZES,
        rounded: ['true', 'false'],
        state: ['upcoming', 'active', 'completed'],
      },
      width: 160,
      render: horizontal,
      root: seg,
      toVariant: toVariant('color', 'size', 'rounded', 'state'),
      text,
      show: {
        ...marker,
        hasLabel: '.steps-content',
        hasLineBefore: line('before'),
        hasLineAfter: line('after'),
        ...focus,
      },
      swap: { icon: '.steps-marker .icon' },
    },
    {
      name: 'Components/Steps/Step/Side label',
      code: (_v, p) => (
        <Step
          label={p.text('label')}
          icon={p.on('hasIcon') ? <Icon name={p.icon('icon')} /> : undefined}
          completedIcon={p.text('completedIcon', '✓')}
          {...p.none(
            'stepNumber',
            'hasNumber',
            'hasLineBefore',
            'hasLineAfter',
            'isFocused'
          )}
        />
      ),
      of: Step,
      when: (_p, el) =>
        flat(el) &&
        /has-label-(left|right)/.test(near(el).className) &&
        /is-rounded/.test(near(el).className) &&
        !/is-(small|medium|large)/.test(near(el).className),
      description:
        'One step in a horizontal row, with its label on the line beside the marker: `labelPosition` right or left.',
      axes: {
        color: colors,
        labelPosition: ['right', 'left'],
        state: ['upcoming', 'active', 'completed'],
      },
      width: 200,
      render: side,
      root: seg,
      toVariant: toVariant('color', 'labelPosition', 'state'),
      text,
      show: {
        ...marker,
        hasLineBefore: line('before'),
        hasLineAfter: line('after'),
        ...focus,
      },
      swap: { icon: '.steps-marker .icon' },
    },
    {
      name: 'Components/Steps/Step/Vertical',
      code: coded,
      of: Step,
      when: (_p, el) => !flat(el) && /is-rounded/.test(near(el).className),
      description:
        'One step in a vertical list. Fill the width, and a long label wraps. Turn `hasLineAfter` off on the last one.',
      axes: {
        color: colors,
        size: SIZES,
        labelPosition: ['right', 'left', 'bottom'],
        state: ['upcoming', 'active', 'completed'],
      },
      width: 160,
      render: vertical,
      root: seg,
      toVariant: toVariant('color', 'size', 'labelPosition', 'state'),
      text,
      show: {
        ...marker,
        hasLabel: '.steps-content',
        hasLineAfter: line('after'),
        ...focus,
      },
      swap: { icon: '.steps-marker .icon' },
    },
    {
      name: 'Components/Steps',
      code: (_v, p) => ({
        value: () => {},
        items: undefined,
        hasNavigation: p.on('hasNavigation'),
        children: p.parts('items'),
        prevLabel: p.on('hasNavigation')
          ? p.text('prevLabel', 'Previous')
          : undefined,
        nextLabel: p.on('hasNavigation')
          ? p.text('nextLabel', 'Next')
          : undefined,
      }),
      of: Steps,
      when: p =>
        p.rounded !== false &&
        p.hasMarker !== false &&
        (p.vertical
          ? p.labelPosition === 'right'
          : !p.labelPosition || p.labelPosition === 'bottom'),
      description:
        'The steps of a journey and where someone is in it. Add or remove steps inside the slot.',
      axes: { vertical: ['false', 'true'], color: colors, size: SIZES },
      width: v => (v.vertical === 'true' ? 240 : 640),
      render: v => (
        <>
          {grown}
          <Steps
            items={items}
            value={1}
            color={val(v.color)}
            size={v.size === 'normal' ? undefined : val(v.size)}
            vertical={v.vertical === 'true'}
            labelPosition={v.vertical === 'true' ? 'right' : undefined}
            hasNavigation
          />
        </>
      ),
      root: h => h.querySelector('.steps'),
      slots: { items: list },
      show: { hasNavigation: { sel: '.steps-navigation', def: false } },
      text: {
        prevLabel: '.steps-navigation .button:first-child',
        nextLabel: '.steps-navigation .button:last-child',
      },
    },
  ],
  examples: [
    {
      title: 'Checkout',
      note: 'The line and the finished markers take the color. Previous and Next come with `hasNavigation`.',
      width: 900,
      render: () => (
        <>
          {grown}
          <Steps
            value={2}
            color="primary"
            hasNavigation
            prevLabel="Back"
            nextLabel="Review order"
            items={[
              { label: 'Cart' },
              { label: 'Shipping' },
              { label: 'Payment' },
              { label: 'Review' },
            ]}
          />
          <Box>
            <Title size="5">Payment</Title>
            <Paragraph>Your card is charged when the order ships.</Paragraph>
          </Box>
        </>
      ),
    },
    {
      title: 'Set up a workspace',
      note: 'Vertical steps suit long labels and narrow columns.',
      render: () => (
        <div style={{ width: 240 }}>
          <Steps
            vertical
            labelPosition="right"
            color="success"
            value={1}
            items={[
              { label: 'Create your account' },
              { label: 'Verify your email' },
              { label: 'Invite your team' },
              { label: 'Start the first project' },
            ]}
          />
        </div>
      ),
    },
    {
      title: 'With icons',
      width: 900,
      render: () => (
        <Steps
          color="link"
          value={1}
          size="medium"
          items={[
            { label: 'Details', icon: <Icon name="user" /> },
            { label: 'Identity', icon: <Icon name="id-card" /> },
            { label: 'Security', icon: <Icon name="lock" /> },
            { label: 'Done', icon: <Icon name="check" /> },
          ]}
        />
      ),
    },
    {
      title: 'Labels on the line',
      note: '`labelPosition` right keeps the row one line high.',
      width: 900,
      render: () => (
        <Steps
          color="info"
          value={1}
          labelPosition="right"
          items={[
            { label: 'Draft' },
            { label: 'In review' },
            { label: 'Approved' },
            { label: 'Published' },
          ]}
        />
      ),
    },
  ],
  docs: {
    summary:
      'Shows a journey someone moves through, such as a checkout or a sign-up, and how far along they are.',
    anatomy: [
      [
        'marker',
        'The circle. It shows a number, an icon or, once the step is done, a check mark.',
      ],
      [
        'line',
        'Joins one marker to the next. It takes the color once the step before it is done.',
      ],
      ['label', 'The name of the step, below the marker or beside it.'],
      [
        'navigation',
        'Optional Previous and Next buttons, turned on with `hasNavigation`.',
      ],
    ],
    usage: [
      'Start from Steps and edit the `items` slot. In a row the steps fill the width and share it equally.',
      'Set each step to completed, active or upcoming with `state`. Keep one active.',
      'On the first step turn `hasLineBefore` off, and on the last turn `hasLineAfter` off.',
      'For an icon in the marker turn `hasIcon` on and `hasNumber` off. For an empty marker turn both off.',
      'To keep the number on a finished step, type it into `completedIcon`. A finished step with an icon keeps its icon.',
      'For `labelPosition` right or left in a row, use Step/Side label. It comes in the normal size only.',
      'For square markers use `rounded` false on Step. On the vertical and side label steps, bind the corner radius of the marker to radius/normal.',
      'Use Timeline for a record of what happened, where there is nothing to fill in.',
    ],
    dos: [
      'Keep labels to one or two words in a row, and use vertical steps when they are longer.',
      'Show every step from the start, so people know how long it takes.',
    ],
    donts: [
      "Don't use it for fewer than three steps.",
      "Don't use it to switch between views. Use Tabs.",
    ],
    states: [
      'upcoming, active and completed come from `value`, the number of the current step.',
      'The active marker is drawn 10% larger. In code that is the `animated` prop, which is on by default.',
      '`isFocused` shows the focus ring of a clickable step. It goes around the whole step, which is what people can click.',
      '`mobileMode` hides the labels or makes them smaller on a phone: turn `hasLabel` off for minimal.',
    ],
    a11y: [
      'The steps are a list, and the current one is marked as the current step.',
      'A completed or upcoming step also says so in words that only a screen reader reads.',
      'A clickable step is a button: Tab reaches it, and Enter and Space press it.',
      'The default grey and some colors fall short of 3:1 on a light page. Keep the labels, so the state never rests on color alone.',
    ],
    props: [
      'value',
      'items',
      'size',
      'color',
      'hasMarker',
      'animated',
      'rounded',
      'vertical',
      'labelPosition',
      'mobileMode',
      'showStepNumbers',
      'hasNavigation',
      'prevLabel',
      'nextLabel',
      'Steps.Step.label',
      'Steps.Step.icon',
      'Steps.Step.clickable',
      'Steps.Step.completedIcon',
    ],
  },
});
