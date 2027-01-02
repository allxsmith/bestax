import { TimeGrid, Calendar, Button } from '@allxsmith/bestax-bulma';
import { kit, COLORS } from 'kit';
const at = (h: number, m = 0) => new Date(2026, 11, 15, h, m);
const size = (v?: string) =>
  v === 'normal' || v === undefined ? undefined : (v as 'small');
const sizes = ['normal', 'small', 'medium', 'large'];
const only = (host: HTMLElement, el: Element | null) => {
  host.style.visibility = 'hidden';
  (el as HTMLElement | null)?.style.setProperty('visibility', 'visible');
};
const WIDTH: Record<string, number> = {
  normal: 440,
  small: 336,
  medium: 544,
  large: 648,
};
const fix = (h: Element) =>
  h.querySelectorAll<HTMLElement>('.time-grid .button').forEach(e => {
    e.style.width = e.getBoundingClientRect().width + 'px';
  });
const picked = (el: Element) => el.classList.contains('is-selected');
export default kit({
  name: 'TimeGrid',
  group: 'Form',
  sets: [
    {
      name: 'Form/TimeGrid/Slot',
      code: 'TimeGrid draws it from `data`, or from `min`, `max` and `step`.',
      of: TimeGrid,
      at: '.button',
      description:
        'One time in a TimeGrid. Set `state` to selected for the picked time and disabled for one that is booked.',
      axes: {
        color: COLORS,
        size: sizes,
        state: [
          'default',
          'hovered',
          'focused',
          'selected',
          'disabled',
          'selected-disabled',
        ],
      },
      cols: 'state',
      render: v => (
        <TimeGrid
          color={v.color as 'link'}
          size={size(v.size)}
          columns={1}
          data={['09:30']}
          defaultValue={/selected/.test(v.state) ? at(9, 30) : undefined}
          disabled={/disabled/.test(v.state)}
        />
      ),
      width: v => WIDTH[v.size] / 4 - 6,
      root: h => h.querySelector('.button'),
      force: v =>
        v.state === 'hovered'
          ? { '.button': ['hover'] }
          : v.state === 'focused'
            ? { '.button': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: (p, el) => ({
        color: p.color ?? 'primary',
        size: p.size ?? 'normal',
        state: el.matches(':disabled')
          ? picked(el)
            ? 'selected-disabled'
            : 'disabled'
          : picked(el)
            ? 'selected'
            : 'default',
      }),
      text: { children: ':root' },
    },
    {
      name: 'Form/TimeGrid',
      of: TimeGrid,
      when: () => false,
      expose: false,
      description:
        'A grid of time slots where one can be picked, the way a booking flow offers its free times.',
      axes: { color: COLORS, disabled: [false, true], size: sizes },
      cols: 'size',
      width: v => WIDTH[v.size],
      render: v => (
        <TimeGrid
          color={v.color as 'link'}
          size={size(v.size)}
          columns={4}
          min="09:00"
          max="12:30"
          step={30}
          defaultValue={at(10)}
          disabled={v.disabled === 'true'}
          unselectableTimes={x => x.getHours() === 11}
        />
      ),
    },
  ],
  examples: [
    {
      title: 'Book a visit',
      note: 'Booked times keep their place and are disabled, so people see what is taken.',
      render: () => (
        <TimeGrid
          label="Pick a time"
          min="09:00"
          max="12:30"
          step={30}
          columns={4}
          defaultValue={at(9, 30)}
          unselectableTimes={x => x.getHours() === 11}
          message="Visits take about 20 minutes."
        />
      ),
      act: fix,
    },
    {
      title: '12-hour clock',
      note: '`hourFormat="12"` writes the slots with AM and PM.',
      render: () => (
        <TimeGrid
          label="Delivery window starts at"
          min="08:00"
          max="16:00"
          step={120}
          columns={3}
          hourFormat="12"
          color="link"
          defaultValue={at(14)}
        />
      ),
      act: fix,
    },
    {
      title: 'Beside a calendar',
      note: 'The grid keeps the day and adds the time.',
      width: 800,
      render: () => (
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <Calendar
            aria-label="Day"
            defaultMonth={at(0)}
            defaultValue={new Date(2026, 11, 18)}
          />
          <div style={{ width: 440 }}>
            <TimeGrid
              label="Friday, December 18"
              min="09:00"
              max="14:30"
              step={30}
              columns={4}
              defaultValue={at(13)}
              unselectableTimes={x => x.getHours() === 12}
            />
            <Button color="primary" style={{ marginTop: 24 }}>
              Book Friday at 13:00
            </Button>
          </div>
        </div>
      ),
    },
    {
      title: 'Nothing free',
      note: 'With an error, the message says what to do next.',
      render: () => (
        <TimeGrid
          label="Pick a time"
          data={['09:00', '10:00', '11:00', '14:00']}
          columns={4}
          disabled
          message="Tuesday is full. Try another day."
          messageColor="danger"
        />
      ),
      act: fix,
    },
  ],
  docs: {
    summary:
      'A grid of time slots where one can be picked, the way a booking flow offers its free times.',
    anatomy: [
      ['label', 'Names the group. It comes from Field.'],
      [
        'slot',
        'An instance of Form/TimeGrid/Slot, one time each. Slots in a row share its width.',
      ],
      ['message', 'Optional. Help or an error under the grid.'],
    ],
    usage: [
      'Duplicate or remove slots to match the times on offer. The grid wraps.',
      '`columns` sets how many slots sit in a row. Left out, as many fit as there is room for.',
      'For a time people type or scroll to, use TimeInput.',
    ],
    dos: [
      'Keep booked times in the grid, disabled.',
      'Use one step between slots, such as every 30 minutes.',
      'Say how long the visit or the delivery takes.',
    ],
    donts: [
      "Don't show more than a day of slots at once.",
      "Don't hide the times that are taken. People wonder where they went.",
    ],
    states: [
      'selected is the picked time.',
      'disabled is a time that is booked, outside `min` and `max`, or ruled out by `unselectableTimes`.',
      '`disabled` on the grid disables every slot.',
    ],
    a11y: [
      'The grid is a radio group: one tab stop, and the arrow keys move the choice.',
      'The label names the group and the message describes it.',
      'Disabled slots keep their text, and the arrow keys skip them.',
    ],
  },
});
