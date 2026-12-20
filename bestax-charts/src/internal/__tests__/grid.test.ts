import { SCALE_BASE, bandAt, buildGrid, colorScale, mixColor } from '../grid';

const keys = { x: 'x', y: 'y', value: 'v' };

describe('buildGrid', () => {
  it('lays the rows out as a cell per pair of categories, row by row', () => {
    const grid = buildGrid(
      [
        { x: 'a', y: 'p', v: 1 },
        { x: 'b', y: 'q', v: 2 },
      ],
      keys
    );
    expect(grid.xs).toEqual(['a', 'b']);
    expect(grid.ys).toEqual(['p', 'q']);
    expect(
      grid.cells.map(cell => [cell.index, cell.x, cell.y, cell.value])
    ).toEqual([
      [0, 'a', 'p', 1],
      [1, 'b', 'p', undefined],
      [2, 'a', 'q', undefined],
      [3, 'b', 'q', 2],
    ]);
    expect(grid.hasEmpty).toBe(true);
  });

  it('says when every cell has a value', () => {
    expect(buildGrid([{ x: 'a', y: 'p', v: 0 }], keys).hasEmpty).toBe(false);
    expect(buildGrid([], keys)).toEqual({
      xs: [],
      ys: [],
      cells: [],
      hasEmpty: false,
    });
  });

  it('puts the categories it is given first, each once, and skips what is not one', () => {
    const grid = buildGrid(
      [
        { x: 'c', y: 1, v: 1 },
        { x: 'a', y: 2, v: 2 },
      ],
      keys,
      ['b', 'a', 'b', Number.NaN as never, true as never],
      [2]
    );
    expect(grid.xs).toEqual(['b', 'a', 'c']);
    expect(grid.ys).toEqual([2, 1]);
  });

  it('matches a category by its text, as it was first written', () => {
    const grid = buildGrid(
      [
        { x: 2024, y: 'p', v: 1 },
        { x: '2024', y: 'p', v: 2 },
        { x: 2025, y: 'p', v: 3 },
      ],
      keys,
      ['2025', '2024']
    );
    expect(grid.xs).toEqual(['2025', '2024']);
    expect(grid.cells.map(cell => cell.value)).toEqual([3, 1]);
  });
});

describe('mixColor', () => {
  it('mixes in oklab, and gives either color as it is at the ends', () => {
    expect(mixColor('red', 100, 'white')).toBe('red');
    expect(mixColor('red', 120, 'white')).toBe('red');
    expect(mixColor('red', 0, 'white')).toBe('white');
    expect(mixColor('red', -5, 'white')).toBe('white');
    expect(mixColor('red', 33.333, 'white')).toBe(
      'color-mix(in oklab, red 33.3%, white)'
    );
  });
});

describe('colorScale', () => {
  it('spans the values a sequential scale colors, or 0 to 1 with none', () => {
    const scale = colorScale({ type: 'sequential', values: [3, -2, 7] });
    expect(scale.stops).toEqual([-2, 7]);
    expect(scale.isKnown).toBe(true);
    const empty = colorScale({ type: 'sequential', values: [] });
    expect(empty.stops).toEqual([0, 1]);
    expect(empty.isKnown).toBe(false);
    expect(
      colorScale({ type: 'diverging', values: [], domain: [-2, 2] }).isKnown
    ).toBe(true);
  });

  it('takes the ends of a domain on a sequential scale, and ignores one that is not', () => {
    expect(
      colorScale({ type: 'sequential', values: [5], domain: [0, 2, 10] }).stops
    ).toEqual([0, 10]);
    expect(
      colorScale({
        type: 'sequential',
        values: [5, 6],
        domain: [0, Number.NaN],
      }).stops
    ).toEqual([5, 6]);
    expect(
      colorScale({ type: 'sequential', values: [5, 6], domain: [1] as never })
        .stops
    ).toEqual([5, 6]);
  });

  it('colors every value the highest color when they are all the same', () => {
    const scale = colorScale({ type: 'sequential', values: [4, 4] });
    expect(scale.colorOf(4)).toBe('var(--bulma-primary)');
    expect(scale.colorOf(5)).toBe('var(--bulma-primary)');
    expect(scale.colorOf(3)).toContain('15%');
  });

  it('spans a large grid without spreading its values into a call', () => {
    const values = Array.from({ length: 200_000 }, (_, index) => index - 1000);
    expect(colorScale({ type: 'sequential', values }).stops).toEqual([
      -1000, 198_999,
    ]);
    expect(colorScale({ type: 'diverging', values }).stops).toEqual([
      -198_999, 0, 198_999,
    ]);
  });

  it('takes the low color on the low end side of a reversed diverging domain', () => {
    const scale = colorScale({
      type: 'diverging',
      values: [],
      domain: [1, -1],
    });
    expect(scale.stops).toEqual([1, 0, -1]);
    expect(scale.colorOf(1)).toBe('var(--bulma-danger)');
    expect(scale.colorOf(-0.5)).toBe(
      `color-mix(in oklab, var(--bulma-info) 50%, ${SCALE_BASE})`
    );
    expect(scale.colorOf(0)).toBe(SCALE_BASE);
  });

  it('centers a diverging scale on zero, reaching the farthest value', () => {
    expect(
      colorScale({ type: 'diverging', values: [-0.2, 0.6] }).stops
    ).toEqual([-0.6, 0, 0.6]);
    expect(colorScale({ type: 'diverging', values: [] }).stops).toEqual([
      -1, 0, 1,
    ]);
    expect(colorScale({ type: 'diverging', values: [0, 0] }).stops).toEqual([
      -1, 0, 1,
    ]);
  });

  it('takes a middle halfway along a domain of two', () => {
    const scale = colorScale({
      type: 'diverging',
      values: [],
      domain: [0, 10],
    });
    expect(scale.stops).toEqual([0, 5, 10]);
    expect(scale.colorOf(5)).toBe(SCALE_BASE);
    expect(scale.colorOf(0)).toBe('var(--bulma-danger)');
    expect(scale.colorOf(-3)).toBe('var(--bulma-danger)');
    expect(scale.colorOf(12)).toBe('var(--bulma-info)');
    expect(scale.valueAt(0)).toBe(0);
    expect(scale.valueAt(0.25)).toBe(2.5);
    expect(scale.valueAt(0.5)).toBe(5);
    expect(scale.valueAt(1)).toBe(10);
  });

  it('draws in the colors it is given', () => {
    const scale = colorScale({
      type: 'diverging',
      values: [-1, 1],
      highColor: 'success',
      lowColor: '#c00',
    });
    expect(scale.colorOf(1)).toBe('var(--bulma-success)');
    expect(scale.colorOf(-0.5)).toBe(
      `color-mix(in oklab, #c00 50%, ${SCALE_BASE})`
    );
  });

  it('runs a sequential scale along its span', () => {
    const scale = colorScale({ type: 'sequential', values: [10, 20] });
    expect(scale.valueAt(0)).toBe(10);
    expect(scale.valueAt(0.5)).toBe(15);
    expect(scale.valueAt(1)).toBe(20);
  });
});

describe('bandAt', () => {
  it('finds the band a point falls in, the first on a shared edge', () => {
    const bands = [{ from: 0, size: 10 }, undefined, { from: 10, size: 10 }];
    expect(bandAt(bands, 5)).toBe(0);
    expect(bandAt(bands, 10)).toBe(0);
    expect(bandAt(bands, 15)).toBe(2);
    expect(bandAt(bands, 25)).toBe(-1);
    expect(bandAt(bands, -1)).toBe(-1);
  });
});
