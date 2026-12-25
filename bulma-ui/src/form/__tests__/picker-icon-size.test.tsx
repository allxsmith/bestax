// A picker's left and right icons take the size of its field, as an Input's
// do, though the field sits in a container of the picker's own.
import type { ComponentType } from 'react';
import { render } from '@testing-library/react';
import { cascade, compilePartial } from '../../__tests__/css-cascade';
import { ConfigProvider } from '../../helpers/Config';
import { Control } from '../Control';
import { DateInput } from '../DateInput';
import { DateInputBase } from '../DateInputBase';
import { DateRangeInput } from '../DateRangeInput';
import { DateTimeInput } from '../DateTimeInput';
import { DateTimeRangeInput } from '../DateTimeRangeInput';
import { MultiDateInput } from '../MultiDateInput';
import { TimeInput } from '../TimeInput';
import { TimeRangeInput } from '../TimeRangeInput';

type Size = 'small' | 'medium' | 'large';
type Picker = ComponentType<{
  size?: Size;
  controlSize?: Size;
  iconRightName?: string;
}>;
const pickers: [string, Picker][] = [
  ['DateInput', DateInput as Picker],
  ['TimeInput', TimeInput as Picker],
  ['DateTimeInput', DateTimeInput as Picker],
  ['MultiDateInput', MultiDateInput as Picker],
  ['DateRangeInput', DateRangeInput as Picker],
  ['TimeRangeInput', TimeRangeInput as Picker],
  ['DateTimeRangeInput', DateTimeRangeInput as Picker],
];

/** The font size the partial gives each icon beside the picker. */
const iconSizes = (container: HTMLElement, prefix = '', has = true) => {
  const css = compilePartial('form/picker-popover', prefix);
  const icons = container.querySelectorAll(
    `.${prefix}control > .${prefix}icon`
  );
  return Array.from(icons, icon =>
    cascade(icon, css, ['font-size'], style => style.fontSize, { has })
  );
};

describe.each(pickers)('%s icons', (_name, Picker) => {
  it.each(['small', 'medium', 'large'] as const)(
    'take the size of a %s field',
    size => {
      for (const prefix of ['', 'bestax-']) {
        const { container } = render(
          <ConfigProvider classPrefix={prefix}>
            <Picker size={size} iconRightName="check" />
          </ConfigProvider>
        );
        const expected = `var(--bulma-size-${size})`;
        expect(iconSizes(container, prefix)).toEqual([expected, expected]);
      }
    }
  );

  it('are left alone in a field with no size', () => {
    const { container } = render(<Picker />);
    expect(iconSizes(container)).toEqual([undefined]);
  });

  it('follow controlSize, and the field’s size over it', () => {
    const { container, rerender } = render(<Picker controlSize="large" />);
    expect(iconSizes(container)).toEqual(['var(--bulma-size-large)']);
    rerender(<Picker controlSize="large" size="small" />);
    expect(iconSizes(container)).toEqual(['var(--bulma-size-small)']);
  });

  it('follow controlSize in a browser without :has()', () => {
    const { container } = render(<Picker size="large" controlSize="large" />);
    expect(iconSizes(container, '', false)).toEqual([
      'var(--bulma-size-large)',
    ]);
  });
});

it('sizes the icon of a Control around a base picker', () => {
  const { container } = render(
    <Control iconLeftName="calendar">
      <DateInputBase size="large" />
    </Control>
  );
  expect(iconSizes(container)).toEqual(['var(--bulma-size-large)']);
});
