import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { DateInput } from './DateInput';
import { DateInputBase } from './DateInputBase';
import { Field } from './Field';
import { Control } from './Control';
import { Block } from '../elements/Block';
import { Paragraph } from '../elements/Paragraph';
import { LocaleProvider } from '../helpers/LocaleProvider';
import { TimeInput } from './TimeInput';
import { DateTimeInput } from './DateTimeInput';
import { DateRangeInput } from './DateRangeInput';
import { Button } from '../elements/Button';

const meta: Meta<typeof DateInput> = {
  title: 'Form/DateInput',
  component: DateInput,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A date picker with a popover calendar and segmented keyboard entry, native HTML date input fallback on touch devices, full keyboard navigation, and locale-aware day/month names via `Intl`.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    presets: {
      control: false,
      description: 'Ready-made values in a list of buttons beside the calendar',
    },
    color: {
      control: 'select',
      options: [
        undefined,
        'primary',
        'link',
        'info',
        'success',
        'warning',
        'danger',
      ],
    },
    size: {
      control: 'select',
      options: [undefined, 'small', 'medium', 'large'],
    },
    granularity: {
      control: 'select',
      options: ['day', 'week', 'month', 'quarter', 'year'],
      description:
        'What the calendar shows and what a selection means: a day, or a week, month, quarter or year, whose value is its first day.',
    },
    weekNumbers: {
      control: 'boolean',
      description:
        'Add a column of week numbers before the days of the day grid.',
    },
    inline: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    editable: { control: 'boolean' },
    popover: { control: 'boolean' },
    isLoading: { control: 'boolean' },
    isRounded: { control: 'boolean' },
    openOnFocus: { control: 'boolean' },
    closeOnSelect: { control: 'boolean' },
    placeholder: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof DateInput>;

export const Default: Story = {
  args: {
    label: 'Pick a date',
    placeholder: 'YYYY-MM-DD',
  },
};

export const Controlled: Story = {
  render: function Render() {
    const [value, setValue] = useState<Date | null>(new Date());
    return (
      <Block>
        <DateInput label="Controlled date" value={value} onChange={setValue} />
        <Paragraph>Selected: {value ? value.toDateString() : '—'}</Paragraph>
      </Block>
    );
  },
};

const daysFromNow = (days: number) => () => {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return day;
};

export const Presets: Story = {
  args: {
    label: 'Due date',
    presets: [
      { label: 'Today', value: daysFromNow(0) },
      { label: 'Tomorrow', value: daysFromNow(1) },
      { label: 'In a week', value: daysFromNow(7) },
      { label: 'No date', value: null },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Choose date' }));
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Tomorrow' })
    );
    await expect(canvas.getByRole('combobox')).not.toHaveValue('');
    await userEvent.click(canvas.getByRole('button', { name: 'Choose date' }));
    await expect(
      await canvas.findByRole('list', { name: 'Presets' })
    ).toBeInTheDocument();
  },
};

export const PresetsInline: Story = {
  render: () => (
    <Block display="flex" flexWrap="wrap">
      {(['small', undefined, 'medium', 'large'] as const).map(size => (
        <Block key={size ?? 'normal'} mr="4" mb="4">
          <DateInput
            label={size ?? 'normal'}
            inline
            size={size}
            defaultValue={new Date(2026, 10, 10)}
            min={new Date(2026, 10, 5)}
            presets={[
              { label: 'Kick-off', value: new Date(2026, 10, 10) },
              { label: 'Release', value: new Date(2026, 11, 1) },
              { label: 'Too early', value: new Date(2026, 10, 2) },
            ]}
          />
        </Block>
      ))}
    </Block>
  ),
};

export const Sizes: Story = {
  render: () => (
    <Block>
      <DateInput label="Small" controlSize="small" size="small" />
      <DateInput label="Default" />
      <DateInput label="Medium" controlSize="medium" size="medium" />
      <DateInput label="Large" controlSize="large" size="large" />
    </Block>
  ),
};

export const Colors: Story = {
  render: () => (
    <Block>
      <DateInput label="Primary" color="primary" />
      <DateInput label="Info" color="info" />
      <DateInput label="Success" color="success" />
      <DateInput label="Warning" color="warning" />
      <DateInput label="Danger" color="danger" />
    </Block>
  ),
};

export const InlineColors: Story = {
  render: () => {
    // The 1st of this month (the 2nd when today is the 1st), so the selected
    // date and today's date both show.
    const picked = new Date();
    picked.setDate(picked.getDate() === 1 ? 2 : 1);
    return (
      <Block display="flex" flexWrap="wrap">
        {(
          ['primary', 'link', 'info', 'success', 'warning', 'danger'] as const
        ).map(color => (
          <Block key={color} mr="4" mb="4">
            <DateInput
              label={color}
              color={color}
              inline
              defaultValue={picked}
            />
          </Block>
        ))}
      </Block>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          "Rendered inline so the calendar is visible without opening the popover: `color` tints the selected date, today's date and, for keyboard users, the focus ring. Tab into the grid to see the ring.",
      },
    },
  },
};

export const States: Story = {
  render: () => (
    <Block>
      <DateInput label="Disabled" disabled />
      <DateInput label="Read only" readOnly defaultValue={new Date()} />
      <DateInput label="Loading" isLoading />
    </Block>
  ),
};

export const Inline: Story = {
  args: {
    label: 'Inline calendar',
    inline: true,
    defaultValue: new Date(),
  },
};

export const MinMax: Story = {
  render: function Render() {
    const today = new Date();
    const min = new Date(today.getFullYear(), today.getMonth(), 1);
    const max = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return (
      <DateInput
        label={`Limited to ${min.toDateString()} – ${max.toDateString()}`}
        min={min}
        max={max}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          '_iOS native picker UI does not enforce `min`/`max` — the user can pick any date. The constraint still fires at form-submission validation, and Android Chrome honors it in the picker UI. Pass `mobileNative={false}` for iOS-side enforcement. ([WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639), still open as of 2026.)_',
      },
    },
  },
};

export const DisabledDates: Story = {
  args: {
    label: 'Weekends are disabled',
    shouldDisableDate: (d: Date) => {
      const day = d.getDay();
      return day === 0 || day === 6;
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          "_HTML has no equivalent to `shouldDisableDate` or `unselectableDates`, so neither iOS Safari nor Android Chrome's native calendar will block any dates. Pass `mobileNative={false}` for native enforcement, or validate in `onChange`._",
      },
    },
  },
};

export const FirstDayOfWeek: Story = {
  args: {
    label: 'Week starts on Monday',
    firstDayOfWeek: 1,
  },
  parameters: {
    docs: {
      description: {
        story:
          "_Both iOS Safari and Android Chrome's native calendars use the device's system locale to determine the week start; `firstDayOfWeek` (and `dayNames`/`monthNames`/`nearbyMonthDays`) are ignored on either platform. Pass `mobileNative={false}` for per-input control._",
      },
    },
  },
};

export const RightToLeft: Story = {
  render: () => (
    <LocaleProvider locale="ar" dir="rtl">
      <Block>
        <DateInput label="التاريخ" mobileNative={false} />
        <TimeInput label="الوقت" />
        <DateTimeInput label="التاريخ والوقت" mobileNative={false} />
        <DateRangeInput label="المدى" mobileNative={false} />
        {/* A picker of the other direction keeps its icon and launcher apart. */}
        <DateInput label="Date" locale="fr" mobileNative={false} />
      </Block>
    </LocaleProvider>
  ),
};

export const Locale: Story = {
  render: () => (
    <Block>
      <DateInput label="ja-JP" locale="ja-JP" defaultValue={new Date()} />
      <DateInput label="fr-FR" locale="fr-FR" defaultValue={new Date()} />
      <DateInput label="de-DE" locale="de-DE" defaultValue={new Date()} />
    </Block>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "_Both iOS Safari and Android Chrome's native calendars always use the device's system locale; the `locale` prop has no effect. Pass `mobileNative={false}` for per-input locale control._",
      },
    },
  },
};

export const CustomFormat: Story = {
  args: {
    label: 'DD/MM/YYYY',
    format: 'DD/MM/YYYY',
    placeholder: 'DD/MM/YYYY',
  },
  parameters: {
    docs: {
      description: {
        story:
          "_Both iOS Safari and Android Chrome's native pickers use the device's system locale format and neither renders `placeholder` text on date inputs. Pass `mobileNative={false}` to control display per-input._",
      },
    },
  },
};

export const Formats: Story = {
  name: 'Formats (compare)',
  render: () => {
    const d = new Date(2026, 4, 30);
    return (
      <Block display="flex" flexDirection="column">
        <DateInput
          label="YYYY-MM-DD (default)"
          defaultValue={d}
          openOnFocus={false}
        />
        <DateInput
          label="DD/MM/YYYY"
          format="DD/MM/YYYY"
          defaultValue={d}
          openOnFocus={false}
        />
        <DateInput
          label="MM-DD-YYYY"
          format="MM-DD-YYYY"
          defaultValue={d}
          openOnFocus={false}
        />
        <DateInput
          label="DD.MM.YY"
          format="DD.MM.YY"
          defaultValue={d}
          openOnFocus={false}
        />
        <DateInput
          label="Intl long — display only"
          format={{ year: 'numeric', month: 'long', day: 'numeric' }}
          defaultValue={d}
          editable={false}
          openOnFocus={false}
        />
      </Block>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'The same date rendered through several `format` strings, plus an `Intl.DateTimeFormatOptions` object. Padded token formats (`YYYY`/`MM`/`DD`) support segmented typing; `Intl` formats are display-only unless you supply a custom `parse`.',
      },
    },
  },
};

export const CustomParse: Story = {
  name: 'Custom parse (Intl format)',
  render: () => {
    const fmt = { year: 'numeric', month: 'long', day: 'numeric' } as const;
    const parse = (s: string): Date | null => {
      const t = Date.parse(s);
      return Number.isNaN(t) ? null : new Date(t);
    };
    return (
      <DateInput
        label="Intl long + custom parse"
        format={fmt}
        parse={parse}
        defaultValue={new Date(2026, 4, 30)}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Token formats parse automatically. For an `Intl.DateTimeFormatOptions` format, pass a `parse` callback so typed text still round-trips to a `Date`.',
      },
    },
  },
};

export const MobileNative: Story = {
  args: {
    label: 'Native mobile picker',
    mobileNative: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          '**Native picker support varies — iOS lags Android.** The OS-native fallback inherits each platform\'s `<input type="date">` behavior. The custom calendar popover (`mobileNative={false}`) honors every prop on every device.\n\n**Honored on Android Chrome but NOT on iOS Safari:** `min`/`max` (Android dims out-of-range dates; iOS lets the user pick anything — only validates on submit, [WebKit bug #225639](https://bugs.webkit.org/show_bug.cgi?id=225639) still open).\n\n**Ignored on BOTH iOS and Android (HTML-spec gaps):** `shouldDisableDate`/`unselectableDates` (no predicate or array equivalent), `firstDayOfWeek`/`dayNames`/`monthNames`/`nearbyMonthDays` (both use device locale), `format`/`locale`/`parse` (both use device locale), `placeholder` (neither renders it).\n\nFor anything in either group, pass `mobileNative={false}` to use the custom calendar popover, or validate in `onChange` / server-side.',
      },
    },
  },
};

export const HorizontalField: Story = {
  args: {
    label: 'Date of birth',
    autoComplete: 'bday',
    horizontal: true,
    placeholder: 'YYYY-MM-DD',
  },
};

export const CustomLauncherIcon: Story = {
  name: 'Launcher — custom glyph',
  args: {
    label: 'Custom launcher glyph',
    triggerIconName: 'calendar-day',
  },
  parameters: {
    docs: {
      description: {
        story:
          'The right-side launcher opens the popover on click. Override its glyph with `triggerIconName`.',
      },
    },
  },
};

export const WithoutLauncher: Story = {
  name: 'Launcher — hidden',
  args: {
    label: 'No launcher (click the field to open)',
    triggerIcon: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Set `triggerIcon={false}` to hide the launcher; the popover still opens on focus / click.',
      },
    },
  },
};

export const Clearable: Story = {
  args: {
    label: 'Due date',
    clearable: true,
    defaultValue: new Date(2026, 5, 12),
  },
  parameters: {
    docs: {
      description: {
        story:
          '`clearable` shows a clear button while the field holds a value. It calls `onChange` with `null` and leaves focus on the field.',
      },
    },
  },
};

export const LauncherInLoadingControl: Story = {
  name: 'Launcher in a loading Control',
  render: () => (
    <Field label="Date">
      <Control iconLeftName="calendar" isLoading>
        <DateInput placeholder="YYYY-MM-DD" />
      </Control>
    </Field>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Inside your own `Control`, set `isLoading` on that `Control`. The launcher gives way to its spinner, which shares the right edge, and so does the launcher of a `DateInputBase` composed the same way.',
      },
    },
  },
};

export const WithIcon: Story = {
  name: 'Left icon (custom glyph / hide)',
  render: () => (
    <Block display="flex" flexDirection="column">
      <DateInput label="Default left icon + right launcher" />
      <DateInput label="Custom left glyph" iconLeftName="calendar-alt" />
      <DateInput label="Left icon hidden" iconLeftName="" />
    </Block>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The decorative left icon shows by default; override its glyph with `iconLeftName`, or hide it with `iconLeftName=""`. It is independent of the right launcher.',
      },
    },
  },
};

export const ManualEntry: Story = {
  args: {
    label: 'Type the date — year / month / day segments',
    defaultValue: new Date(2024, 5, 7),
    openOnFocus: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Click into the field and the **year** segment highlights. Use ↑/↓ to change it, →/← to move between year, month, and day, or just type digits — the caret auto-advances across the `-` separators (which you can also type to jump). Segment mode activates whenever `format` is a token string with padded tokens (`YYYY`, `MM`, `DD`); `Intl` formats and single-char tokens fall back to free-form text. `openOnFocus={false}` here so the popover does not cover the field.',
      },
    },
  },
};

export const ManualEntryCustomFormat: Story = {
  args: {
    label: 'DD/MM/YYYY with slash separators',
    format: 'DD/MM/YYYY',
    defaultValue: new Date(2024, 5, 7),
    openOnFocus: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Day-first order with `/` separators. Type `25/12/2026` straight through — typing `/` jumps to the next segment, and the day auto-advances after a digit ≥ 4 while the month waits for a possible second digit.',
      },
    },
  },
};

export const ManualEntryControlled: Story = {
  render: function Render() {
    const [value, setValue] = useState<Date | null>(new Date(2024, 5, 7));
    return (
      <Block>
        <DateInput
          label="Arrow or type — value updates live"
          value={value}
          onChange={setValue}
          openOnFocus={false}
        />
        <Paragraph>Selected: {value ? value.toDateString() : '—'}</Paragraph>
      </Block>
    );
  },
};

export const ManualEntryFreeForm: Story = {
  args: {
    label: 'Free-form (Intl format)',
    format: { year: 'numeric', month: 'long', day: 'numeric' },
    defaultValue: new Date(2024, 5, 7),
    openOnFocus: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'When `format` is an `Intl.DateTimeFormatOptions` object (or uses single-char tokens like `D`/`M`), segment mode disables: focusing does not highlight a segment.',
      },
    },
  },
};

export const ManualEntryMinMax: Story = {
  render: function Render() {
    const now = new Date();
    const min = new Date(now.getFullYear(), now.getMonth(), 1);
    const max = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return (
      <DateInput
        label={`Clamped to ${min.toDateString()} – ${max.toDateString()}`}
        min={min}
        max={max}
        defaultValue={new Date(now.getFullYear(), now.getMonth(), 15)}
        openOnFocus={false}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `min`/`max` set, every keystroke and ↑/↓ arrow is clamped to the bounds — an out-of-range candidate is silently rejected, the same as the calendar disabling it.',
      },
    },
  },
};

export const ManualEntryDisabledDates: Story = {
  args: {
    label: 'Weekends rejected while typing',
    shouldDisableDate: (d: Date) => {
      const day = d.getDay();
      return day === 0 || day === 6;
    },
    defaultValue: new Date(2024, 5, 7),
    openOnFocus: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'The `shouldDisableDate` predicate also vetoes manual entry — typing or arrowing to a weekend is rejected, and the calendar shows those days disabled.',
      },
    },
  },
};

export const ManualEntryLocale: Story = {
  render: () => (
    <Block>
      <DateInput
        label="ja-JP"
        locale="ja-JP"
        defaultValue={new Date()}
        openOnFocus={false}
      />
      <DateInput
        label="fr-FR"
        locale="fr-FR"
        defaultValue={new Date()}
        openOnFocus={false}
      />
      <DateInput
        label="de-DE"
        locale="de-DE"
        defaultValue={new Date()}
        openOnFocus={false}
      />
    </Block>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The same locales, typing-first — `openOnFocus={false}` keeps the calendar closed until you use the launcher icon or `Alt+↓`, so each field takes segmented entry directly.',
      },
    },
  },
};

export const ManualEntryFirstDayOfWeek: Story = {
  args: {
    label: 'Week starts on Monday',
    firstDayOfWeek: 1,
    openOnFocus: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `openOnFocus={false}` the Monday-first calendar only opens from the launcher icon or `Alt+↓` — focusing the field starts segmented typing instead.',
      },
    },
  },
};

export const ManualEntryLauncherIcon: Story = {
  args: {
    label: 'Custom launcher glyph',
    triggerIconName: 'calendar-day',
    openOnFocus: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `openOnFocus={false}` the custom `triggerIconName` launcher (or `Alt+↓`) is the only way to open the calendar — clicking into the field just starts typing.',
      },
    },
  },
};

export const ManualEntrySizes: Story = {
  render: () => (
    <Block>
      <DateInput
        label="Small"
        controlSize="small"
        size="small"
        openOnFocus={false}
      />
      <DateInput label="Default" openOnFocus={false} />
      <DateInput
        label="Medium"
        controlSize="medium"
        size="medium"
        openOnFocus={false}
      />
      <DateInput
        label="Large"
        controlSize="large"
        size="large"
        openOnFocus={false}
      />
    </Block>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Every size with `openOnFocus={false}` — segmented typing works the same at each scale, and the calendar waits for the launcher icon or `Alt+↓`.',
      },
    },
  },
};

export const ManualEntryColors: Story = {
  render: () => (
    <Block>
      <DateInput label="Primary" color="primary" openOnFocus={false} />
      <DateInput label="Info" color="info" openOnFocus={false} />
      <DateInput label="Success" color="success" openOnFocus={false} />
      <DateInput label="Warning" color="warning" openOnFocus={false} />
      <DateInput label="Danger" color="danger" openOnFocus={false} />
    </Block>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Every color with `openOnFocus={false}` — type into each field directly; the calendar only opens from the launcher icon or `Alt+↓`.',
      },
    },
  },
};

export const ManualEntryHorizontalField: Story = {
  args: {
    label: 'Date of birth',
    autoComplete: 'bday',
    horizontal: true,
    placeholder: 'YYYY-MM-DD',
    openOnFocus: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'The horizontal layout with `openOnFocus={false}` — focus drops you straight into segmented typing, and the calendar stays behind the launcher icon or `Alt+↓`.',
      },
    },
  },
};

export const ManualEntryCustomParse: Story = {
  render: () => {
    const fmt = { year: 'numeric', month: 'long', day: 'numeric' } as const;
    const parse = (s: string): Date | null => {
      const t = Date.parse(s);
      return Number.isNaN(t) ? null : new Date(t);
    };
    return (
      <DateInput
        label="Intl long + custom parse"
        format={fmt}
        parse={parse}
        defaultValue={new Date(2026, 4, 30)}
        openOnFocus={false}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'An `Intl` format has no segments, so typing is free-form and the `parse` callback turns the text you type back into a `Date` on Enter or blur. `openOnFocus={false}` keeps the calendar behind the launcher icon or `↓` while you type.',
      },
    },
  },
};

export const MonthPicker: Story = {
  render: function Render() {
    // Held in state so `min` keeps one identity across renders.
    const [today] = useState(() => new Date());
    const [value, setValue] = useState<Date | null>(null);
    return (
      <Block>
        <DateInput
          label="Card expiry"
          granularity="month"
          format="MM/YY"
          placeholder="MM/YY"
          min={today}
          value={value}
          onChange={setValue}
        />
        <Paragraph>
          Value: {value ? value.toDateString() : 'none'} (the first of the
          month)
        </Paragraph>
      </Block>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          '`granularity="month"` opens on a grid of the year\'s months, and the header steps a year at a time. Picking a month commits its first day. `min` is today, so past months are disabled while this month stays selectable though part of it has passed.',
      },
    },
  },
};

export const WeekPicker: Story = {
  args: {
    label: 'Sprint week',
    granularity: 'week',
    firstDayOfWeek: 1,
    weekNumbers: true,
    inline: true,
    defaultValue: new Date(2026, 11, 14),
  },
  parameters: {
    docs: {
      description: {
        story:
          '`granularity="week"` keeps the day grid and picks a whole week: the row answers hover and keyboard focus, and a click on any of its days commits the week\'s first day, by `firstDayOfWeek`. `weekNumbers` adds the week-number column, in ISO 8601 numbers when the week starts on Monday.',
      },
    },
  },
};

export const WeekPickerField: Story = {
  args: {
    label: 'Sprint week',
    granularity: 'week',
    defaultValue: new Date(2026, 11, 13),
    mobileNative: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Behind a field, a week is written as its first day. Typing is free-form here: type a date and the picker takes the week holding it on Enter or as you leave the field.',
      },
    },
  },
};

export const QuarterPicker: Story = {
  args: {
    label: 'Reporting quarter',
    granularity: 'quarter',
    defaultValue: new Date(2026, 6, 1),
  },
  parameters: {
    docs: {
      description: {
        story:
          '`granularity="quarter"` opens on the year\'s four quarters, and the header steps a year at a time. Picking one commits its first day, and the field reads `2026-Q3`: type the year, then a digit from 1 to 4.',
      },
    },
  },
};

export const InlineQuarterPicker: Story = {
  args: {
    label: 'Reporting quarter',
    granularity: 'quarter',
    inline: true,
    defaultValue: new Date(2026, 6, 1),
  },
  parameters: {
    docs: {
      description: {
        story:
          'Rendered inline, the quarter grid shows without a popover. Each quarter is named by the text it shows.',
      },
    },
  },
};

export const WeekNumbers: Story = {
  args: {
    label: 'Delivery date',
    weekNumbers: true,
    inline: true,
    defaultValue: new Date(2026, 11, 14),
  },
  parameters: {
    docs: {
      description: {
        story:
          '`weekNumbers` adds a column of week numbers to the day grid at any granularity. With the week starting on Sunday, as here, week 1 is the one holding 1 January.',
      },
    },
  },
};

export const YearPicker: Story = {
  args: {
    label: 'Graduation year',
    granularity: 'year',
    min: new Date(1950, 0, 1),
    max: new Date(2035, 11, 31),
  },
  parameters: {
    docs: {
      description: {
        story:
          '`granularity="year"` makes the year list the selection surface: picking a year commits 1 January of it. Arrow keys move through the list, Home and End jump to its ends, and `min`/`max` bound it.',
      },
    },
  },
};

export const InlineMonthPicker: Story = {
  args: {
    label: 'Billing period',
    granularity: 'month',
    inline: true,
    defaultValue: new Date(),
  },
  parameters: {
    // An axe exemption, with its reason in src/__tests__/stories-a11y.test.ts.
    a11y: {
      config: {
        rules: [{ id: 'label-content-name-mismatch', enabled: false }],
      },
    },
    docs: {
      description: {
        story:
          'Rendered inline, the month grid shows without a popover. With a `name`, the hidden form value is `YYYY-MM`.',
      },
    },
  },
};

export const PickerOnly: Story = {
  args: {
    label: 'Picker only (no typing)',
    editable: false,
    defaultValue: new Date(),
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `editable={false}` the field is not typeable — segment keys and digits are inert — but the calendar popover still opens on click or focus.',
      },
    },
  },
};

export const InputOnly: Story = {
  args: {
    label: 'Input only (no popover)',
    popover: false,
    defaultValue: new Date(),
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `popover={false}` there is no calendar — the field accepts segmented keyboard entry only. Useful in dense forms where a popover would be overkill.',
      },
    },
  },
};

const corners = [
  'bottom-left',
  'bottom-right',
  'top-left',
  'top-right',
] as const;

// Opens each input in turn and checks, in a real browser, that its panel sits
// on the input's edge, the gap away, and holds its content. jsdom does no
// layout, so it cannot see where a panel lands.
const playCorners: Story['play'] = async ({ canvasElement }) => {
  const page = within(canvasElement.ownerDocument.body);
  const inputs = within(canvasElement).getAllByRole('combobox');
  for (const [i, position] of corners.entries()) {
    await userEvent.click(inputs[i]);
    const panel = await page.findByRole('dialog');
    // The open animation slides the panel, so measure where it lands. A
    // cancelled animation rejects `finished` and no longer moves the panel,
    // so it is settled rather than awaited.
    await Promise.allSettled(panel.getAnimations().map(a => a.finished));
    const anchor = inputs[i].parentElement!.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const gap = parseFloat(
      getComputedStyle(panel).getPropertyValue('--bulma-picker-popover-offset')
    );
    const off = (actual: number, expected: number) =>
      Math.round(Math.abs(actual - expected));
    expect({
      position,
      vertical: position.startsWith('bottom')
        ? off(box.top, anchor.bottom + gap)
        : off(box.bottom, anchor.top - gap),
      horizontal: position.endsWith('left')
        ? off(box.left, anchor.left)
        : off(box.right, anchor.right),
      // The scroll and client sizes are each rounded to whole pixels, so
      // 1px apart is rounding. A collapsed panel overflows by its content.
      overflow: Math.max(
        panel.scrollHeight - panel.clientHeight - 1,
        panel.scrollWidth - panel.clientWidth - 1,
        0
      ),
    }).toEqual({ position, vertical: 0, horizontal: 0, overflow: 0 });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
  }
};

export const Positions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`position` picks the corner of the input the calendar opens from, `--bulma-picker-popover-offset` away from it. Each input here opens from a different one.',
      },
    },
  },
  render: () => (
    <Block>
      {corners.map(position => (
        <DateInput
          key={position}
          label={`position="${position}"`}
          position={position}
        />
      ))}
    </Block>
  ),
  // In place, the gap is a margin on the side facing the input, and it has
  // to add up with the corner's inset for the panel to land the gap away.
  play: playCorners,
};

export const AppendToBody: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`appendToBody` renders the calendar into `document.body`, fixed to the viewport at the input, so a parent that clips its overflow cannot cut it off. Each input here opens from a different `position`.',
      },
    },
  },
  render: () => (
    <Block>
      {corners.map(position => (
        <DateInput
          key={position}
          label={`position="${position}"`}
          position={position}
          appendToBody
        />
      ))}
    </Block>
  ),
  // A portaled panel that keeps its corner's own `right` or `bottom`
  // stretches to the viewport's right edge or collapses to its padding.
  play: playCorners,
};

export const Composed: Story = {
  render: () => (
    <Field label="Manually composed">
      <Control iconLeftName="calendar">
        <DateInputBase placeholder="YYYY-MM-DD" />
      </Control>
    </Field>
  ),
};

export const InForm: Story = {
  render: function Render() {
    const [submitted, setSubmitted] = useState<string | null>(null);
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSubmitted(String(fd.get('booking') ?? ''));
        }}
      >
        <DateInput
          label="Booking date"
          name="booking"
          required
          defaultValue={new Date()}
        />
        <Block>
          <Button type="submit" color="primary">
            Submit
          </Button>
        </Block>
        {submitted !== null && (
          <Paragraph>Submitted booking={submitted}</Paragraph>
        )}
      </form>
    );
  },
};
