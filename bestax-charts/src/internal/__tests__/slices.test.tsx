import { render } from '@testing-library/react';
import type { LabelProps, TooltipContentProps } from 'recharts';
import { labelWidth, shownSlices, sliceLabel, slicesTooltip } from '../slices';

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
        textFill: 'var(--bulma-black)',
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

describe('labelWidth', () => {
  it('counts each character at about its width in ems, a little over', () => {
    // Digits and lowercase letters at 0.65em, stops and spaces at 0.4em.
    expect(labelWidth('12.5', 10)).toBeCloseTo(23.5);
    expect(labelWidth('ab c', 10)).toBeCloseTo(23.5);
    // Capitals at 0.8em, and % and the widest letters at a full em.
    expect(labelWidth('AB', 10)).toBeCloseTo(16);
    expect(labelWidth('%Mw', 10)).toBeCloseTo(30);
  });

  it('gives letters past ASCII more room, and CJK a full em', () => {
    expect(labelWidth('Éж', 10)).toBeCloseTo(18);
    expect(labelWidth('円', 10)).toBeCloseTo(10);
    // A narrow no-break space, as a locale writes between digits, is narrow.
    expect(labelWidth('1\u202f234', 10)).toBeCloseTo(30);
  });
});
