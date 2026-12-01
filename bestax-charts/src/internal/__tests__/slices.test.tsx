import { render } from '@testing-library/react';
import type { LabelProps, TooltipContentProps } from 'recharts';
import { chartTokens, readableTextOn } from '../colors';
import { shownSlices, sliceLabel, slicesTooltip } from '../slices';

describe('readableTextOn', () => {
  it('writes on a Bulma color with its invert variable', () => {
    expect(readableTextOn('primary')).toBe('var(--bulma-primary-invert)');
    expect(readableTextOn('danger-60')).toBe('var(--bulma-danger-60-invert)');
    expect(readableTextOn('info-dark')).toBe('var(--bulma-info-dark-invert)');
    expect(readableTextOn('link-light')).toBe('var(--bulma-link-light-invert)');
    expect(readableTextOn('success-soft')).toBe(
      'var(--bulma-success-soft-invert)'
    );
    expect(readableTextOn('white')).toBe('var(--bulma-white-invert)');
    expect(readableTextOn('dark')).toBe('var(--bulma-dark-invert)');
  });

  it('writes on anything Bulma has no invert for with the text token', () => {
    expect(readableTextOn('grey-dark')).toBe(chartTokens.text);
    expect(readableTextOn('black-bis')).toBe(chartTokens.text);
    expect(readableTextOn('primary-invert')).toBe(chartTokens.text);
    expect(readableTextOn('primary-on-scheme')).toBe(chartTokens.text);
    expect(readableTextOn('#123456')).toBe(chartTokens.text);
    expect(readableTextOn('var(--brand)')).toBe(chartTokens.text);
  });
});

describe('shownSlices', () => {
  it('keeps each slice its color and gives it its share of those shown', () => {
    const shown = shownSlices(
      [
        { name: 'a', value: 1 },
        { name: 'b', value: 3, color: 'grey' },
        { name: 'c', value: 1 },
      ],
      ['a']
    );
    expect(shown).toEqual([
      {
        name: 'b',
        value: 3,
        fill: 'var(--bulma-grey)',
        textFill: chartTokens.text,
        share: 0.75,
      },
      {
        name: 'c',
        value: 1,
        // The third of the palette, as when nothing is hidden.
        fill: 'var(--bulma-info)',
        textFill: 'var(--bulma-info-invert)',
        share: 0.25,
      },
    ]);
  });

  it('gives every slice no share of a total of nothing', () => {
    expect(shownSlices([{ name: 'a', value: 0 }], [])[0].share).toBe(0);
  });
});

describe('slicesTooltip', () => {
  const content = slicesTooltip(
    shownSlices([{ name: 'a', value: 2 }], []),
    undefined,
    value => String(value),
    share => `${share * 100}%`
  );
  const props = (over: Partial<TooltipContentProps>) =>
    ({ active: true, payload: [], ...over }) as TooltipContentProps;

  it('draws nothing while inactive, with no item, or for a slice not shown', () => {
    expect(
      content(
        props({ active: false, payload: [{ payload: { name: 'a' } }] as never })
      )
    ).toBeNull();
    expect(content(props({}))).toBeNull();
    expect(content(props({ payload: undefined }))).toBeNull();
    expect(content(props({ payload: [{}] as never }))).toBeNull();
    expect(
      content(props({ payload: [{ payload: { name: 'b' } }] as never }))
    ).toBeNull();
  });

  it('draws the slice, then its share', () => {
    const { container } = render(
      <>{content(props({ payload: [{ payload: { name: 'a' } }] as never }))}</>
    );
    expect(container).toHaveTextContent('a2Share100%');
  });
});

describe('sliceLabel', () => {
  it('writes each slice its own text, in its own fill', () => {
    const content = sliceLabel(['one', 'two'], ['red', 'blue']);
    const { container } = render(
      <svg>
        {content({
          index: 1,
          viewBox: { x: 0, y: 0, width: 100, height: 20 },
          position: 'inside',
          value: 'ignored',
        } as LabelProps)}
      </svg>
    );
    const text = container.querySelector('text')!;
    expect(text).toHaveTextContent('two');
    expect(text).toHaveAttribute('fill', 'blue');
  });
});
