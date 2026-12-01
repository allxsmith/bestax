import { render } from '@testing-library/react';
import type { TooltipContentProps } from 'recharts';
import { colorAt, defaultColor, resolveColor } from '../colors';
import { ChartTooltip } from '../ChartTooltip';
import { rowsTooltip } from '../cartesian';

describe('colors', () => {
  it('draws Bulma names with their variables and anything else as written', () => {
    expect(resolveColor('primary')).toBe('var(--bulma-primary)');
    expect(resolveColor('grey-light')).toBe('var(--bulma-grey-light)');
    expect(resolveColor('info-dark')).toBe('var(--bulma-info-dark)');
    expect(resolveColor('success-05')).toBe('var(--bulma-success-05)');
    expect(resolveColor('#abcdef')).toBe('#abcdef');
    expect(resolveColor('url(#stripes)')).toBe('url(#stripes)');
  });

  it('runs through the palette, then its dark shades, then its light ones', () => {
    expect(defaultColor(0)).toBe('primary');
    expect(defaultColor(5)).toBe('danger');
    expect(defaultColor(6)).toBe('primary-dark');
    expect(defaultColor(12)).toBe('primary-light');
    expect(defaultColor(18)).toBe('primary');
    expect(colorAt(undefined, 1)).toBe('var(--bulma-link)');
    expect(colorAt('warning', 1)).toBe('var(--bulma-warning)');
  });
});

describe('ChartTooltip', () => {
  it('draws nothing with no title and no rows', () => {
    const { container } = render(<ChartTooltip rows={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('draws rows without a swatch when they have no color', () => {
    const { container } = render(
      <ChartTooltip rows={[{ key: 'a', name: 'Total', value: '3' }]} />
    );
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('.chart-tooltip-title')).toBeNull();
    expect(container).toHaveTextContent('Total3');
  });
});

describe('rowsTooltip', () => {
  const content = rowsTooltip([{ name: 'a', label: 'A' }], ['red'], [], value =>
    String(value)
  );
  const props = (over: Partial<TooltipContentProps>) =>
    ({ active: true, payload: [], ...over }) as TooltipContentProps;

  it('draws nothing while inactive or with no row', () => {
    expect(content(props({ active: false }))).toBeNull();
    expect(content(props({}))).toBeNull();
  });

  it('draws the row with no heading when there is no label', () => {
    const { container } = render(
      <>{content(props({ payload: [{ payload: { a: 1 } }] as never }))}</>
    );
    expect(container.querySelector('.chart-tooltip-title')).toBeNull();
    expect(container).toHaveTextContent('A1');
  });
});
