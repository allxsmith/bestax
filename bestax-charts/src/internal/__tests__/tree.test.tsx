import { render } from '@testing-library/react';
import type { TooltipContentProps } from 'recharts';
import { readableTextOn } from '../colors';
import {
  NODE_KEY,
  buildTree,
  fitsInRect,
  fitsInSector,
  itemOf,
  textWidth,
  treeTooltip,
} from '../tree';

describe('readableTextOn', () => {
  it('writes on a Bulma color in its invert', () => {
    expect(readableTextOn('primary')).toBe('var(--bulma-primary-invert)');
    expect(readableTextOn('danger-60')).toBe('var(--bulma-danger-60-invert)');
    expect(readableTextOn('info-dark')).toBe('var(--bulma-info-dark-invert)');
    expect(readableTextOn('link-soft')).toBe('var(--bulma-link-soft-invert)');
    expect(readableTextOn('white')).toBe('var(--bulma-white-invert)');
    expect(readableTextOn('dark')).toBe('var(--bulma-dark-invert)');
  });

  it('writes on an invert in its color, and on an on-scheme color in the scheme’s', () => {
    expect(readableTextOn('success-invert')).toBe('var(--bulma-success)');
    expect(readableTextOn('warning-on-scheme')).toBe(
      'var(--bulma-scheme-main)'
    );
  });

  it('writes on a grey in white or black', () => {
    expect(readableTextOn('grey-dark')).toBe('var(--bulma-white)');
    expect(readableTextOn('black-bis')).toBe('var(--bulma-white)');
    expect(readableTextOn('grey')).toBe('var(--bulma-black)');
    expect(readableTextOn('white-ter')).toBe('var(--bulma-black)');
  });

  it('writes on any other color in the chart’s text color', () => {
    expect(readableTextOn('#123456')).toContain('--bulma-chart-text-color');
    expect(readableTextOn('url(#stripes)')).toContain(
      '--bulma-chart-text-color'
    );
  });
});

describe('buildTree', () => {
  it('sums each group, shares out the whole and colors each branch', () => {
    const tree = buildTree([
      {
        name: 'A',
        children: [
          { name: 'A1', value: 3, children: [] },
          { name: 'A2', value: 1, color: 'danger' },
        ],
      },
      { name: 'B', value: 4 },
    ]);
    expect(tree.total).toBe(8);
    expect(tree.levels).toBe(2);
    expect(
      tree.items.map(item => [item.path.join('/'), item.value, item.share])
    ).toEqual([
      ['A', 4, 0.5],
      ['A/A1', 3, 0.375],
      ['A/A2', 1, 0.125],
      ['B', 4, 0.5],
    ]);
    expect(tree.items.map(item => item.color)).toEqual([
      'primary',
      'primary',
      'danger',
      'link',
    ]);
    expect(tree.items[2].indexPath).toEqual([0, 1]);
  });

  it('is empty for no data', () => {
    expect(buildTree([])).toEqual({
      roots: [],
      items: [],
      total: 0,
      levels: 0,
    });
  });
});

describe('itemOf', () => {
  it('reads the item an entry carries, if any', () => {
    const [item] = buildTree([{ name: 'A', value: 1 }]).items;
    expect(itemOf({ [NODE_KEY]: item })).toBe(item);
    expect(itemOf({})).toBeUndefined();
    expect(itemOf(undefined)).toBeUndefined();
    expect(itemOf('A')).toBeUndefined();
  });
});

describe('treeTooltip', () => {
  const content = treeTooltip(undefined, String, String);
  const props = (over: Partial<TooltipContentProps>) =>
    ({ active: true, payload: [], ...over }) as TooltipContentProps;

  it('draws nothing while inactive or with no node', () => {
    const [item] = buildTree([{ name: 'A', value: 1 }]).items;
    expect(
      content(
        props({
          active: false,
          payload: [{ payload: { [NODE_KEY]: item } }] as never,
        })
      )
    ).toBeNull();
    expect(content(props({}))).toBeNull();
    expect(content(props({ payload: undefined }))).toBeNull();
  });

  it('draws the node’s path, value and share', () => {
    const [, child] = buildTree([
      { name: 'A', children: [{ name: 'B', value: 2 }] },
    ]).items;
    const { container } = render(
      <>
        {content(
          props({ payload: [{ payload: { [NODE_KEY]: child } }] as never })
        )}
      </>
    );
    expect(container).toHaveTextContent('A / BValue2Share1');
  });
});

describe('fitting labels', () => {
  it('estimates text from an average character', () => {
    expect(textWidth('abcde')).toBe(36);
  });

  it('fits text in a rectangle with room around it', () => {
    expect(fitsInRect('abcde', 44, 20)).toBe(true);
    expect(fitsInRect('abcde', 43, 20)).toBe(false);
    expect(fitsInRect('abcde', 44, 19)).toBe(false);
  });

  const sector = {
    cx: 0,
    cy: 0,
    innerRadius: 50,
    outerRadius: 100,
    startAngle: 0,
    endAngle: 90,
  };

  it('fits text in a ring sector whose radii and angles hold it', () => {
    expect(fitsInSector('ab', sector)).toBe(true);
    // Too wide for the ring.
    expect(fitsInSector('a'.repeat(12), sector)).toBe(false);
    // Too wide for the angle, in a thick ring.
    expect(
      fitsInSector('a'.repeat(6), {
        ...sector,
        innerRadius: 0,
        outerRadius: 400,
        startAngle: 44,
        endAngle: 46,
      })
    ).toBe(false);
  });

  it('measures a sector the same drawn either way round', () => {
    expect(fitsInSector('ab', { ...sector, startAngle: 90, endAngle: 0 })).toBe(
      true
    );
    expect(
      fitsInSector('ab', { ...sector, startAngle: -270, endAngle: -360 })
    ).toBe(true);
  });

  it('fits text anywhere around a full ring', () => {
    expect(
      fitsInSector('abc', { ...sector, startAngle: 90, endAngle: -270 })
    ).toBe(true);
  });
});
