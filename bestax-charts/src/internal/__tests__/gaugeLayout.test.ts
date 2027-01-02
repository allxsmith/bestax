import {
  gaugeTicks,
  layoutRound,
  layoutStraight,
  placeFigures,
  readSweep,
  roundHeight,
  straightInset,
  textWidth,
  type Sweep,
} from '../gaugeLayout';

const usual: Sweep = { start: 210, turn: -240 };
const write = (value: number) => value.toLocaleString('en-US');

const layoutAt = (
  width: number,
  scale: { min: number; max: number },
  {
    sweep = usual,
    count = 5,
    hasOuter = true,
  }: { sweep?: Sweep; count?: number; hasOuter?: boolean } = {}
) => {
  const { share, pixels } = roundHeight(sweep);
  const height = Math.min(200, width * share + pixels);
  return layoutRound({
    width,
    height,
    sweep,
    scale,
    ticks: gaugeTicks(scale, count, write),
    hasOuter,
  });
};

/** The points of a path of straight lines. */
const points = (path: string) =>
  [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({
    x: Number(x),
    y: Number(y),
  }));

describe('textWidth', () => {
  it('takes punctuation as narrow and CJK characters as wide', () => {
    expect(textWidth('12', 10)).toBeCloseTo(12);
    expect(textWidth('1,2', 10)).toBeCloseTo(15.3);
    expect(textWidth('正常', 10)).toBeCloseTo(20);
  });
});

describe('gaugeTicks', () => {
  it('gives both ends first, then the round values between them', () => {
    const values = (min: number, max: number, count = 5) =>
      gaugeTicks({ min, max }, count, write).map(tick => tick.value);
    expect(values(0, 10)).toEqual([0, 10, 2.5, 5, 7.5]);
    expect(values(-40, 60)).toEqual([-40, 60, -25, 0, 25, 50]);
    expect(values(0, 1, NaN)).toEqual([0, 1]);
  });

  it('stays small whatever count it is given', () => {
    expect(
      gaugeTicks({ min: 0, max: 10 }, 1e9, write).length
    ).toBeLessThanOrEqual(60);
  });
});

describe('readSweep', () => {
  it('holds a sweep to a turn and refuses one of no size', () => {
    expect(readSweep(210, -30)).toEqual(usual);
    expect(readSweep(900, 0)).toEqual({ start: 900, turn: -360 });
    expect(readSweep(0, 900)).toEqual({ start: 0, turn: 360 });
    expect(readSweep(90, 90)).toBeNull();
    expect(readSweep(NaN, 90)).toBeNull();
    expect(readSweep(90, Infinity)).toBeNull();
  });
});

describe('layoutRound', () => {
  it.each([120, 160, 260, 600])(
    'keeps every tick inside a width of %i and clear of the others',
    width => {
      const { ticks } = layoutAt(width, { min: 0, max: 20000 }, { count: 11 });
      const boxes = ticks.map(tick => {
        const text = textWidth(tick.text, 12);
        const left =
          tick.anchor === 'middle'
            ? tick.x - text / 2
            : tick.anchor === 'end'
              ? tick.x - text
              : tick.x;
        return { left, right: left + text, top: tick.y - 11, bottom: tick.y };
      });
      boxes.forEach((box, index) => {
        expect(box.left).toBeGreaterThanOrEqual(-0.5);
        expect(box.right).toBeLessThanOrEqual(width + 0.5);
        for (const other of boxes.slice(index + 1)) {
          expect(
            box.right <= other.left ||
              other.right <= box.left ||
              box.bottom <= other.top ||
              other.bottom <= box.top
          ).toBe(true);
        }
      });
    }
  );

  it('keeps the ends of the scale and drops ticks there is no room for', () => {
    const scale = { min: 0, max: 20000 };
    const wide = layoutAt(300, scale).ticks.map(tick => tick.text);
    const narrow = layoutAt(130, scale).ticks.map(tick => tick.text);
    expect(wide).toEqual(['0', '20,000', '5,000', '10,000', '15,000']);
    expect(narrow.slice(0, 2)).toEqual(['0', '20,000']);
    expect(narrow.length).toBeLessThan(wide.length);
  });

  it('writes one of the two ends where a whole turn joins them', () => {
    const { ticks } = layoutAt(
      260,
      { min: 0, max: 10 },
      { sweep: { start: 270, turn: -360 } }
    );
    expect(ticks.map(tick => tick.text)).not.toContain('10');
    expect(ticks[0]).toMatchObject({ text: '0', anchor: 'middle' });
  });

  it.each([
    [150, -120],
    [120, -60],
    [100, -20],
    [60, -120],
    [210, -60],
    [-30, -120],
    [180, -180],
    [210, -240],
  ])(
    'keeps the pointers in the box where the ring starts at %i and turns %i',
    (start, turn) => {
      const sweep = { start, turn };
      const { share, pixels } = roundHeight(sweep);
      for (const width of [120, 260, 600, 900]) {
        for (const most of [200, 600]) {
          const height = Math.min(most, width * share + pixels);
          const scale = { min: 0, max: 100 };
          const layout = layoutRound({
            width,
            height,
            sweep,
            scale,
            ticks: gaugeTicks(scale, 5, write),
            hasOuter: true,
          });
          for (const value of [0, 25, 50, 75, 100]) {
            for (const { x, y } of points(layout.pointer(value, true))) {
              expect(x).toBeGreaterThanOrEqual(0);
              expect(x).toBeLessThanOrEqual(width);
              expect(y).toBeGreaterThanOrEqual(0);
              expect(y).toBeLessThanOrEqual(height);
            }
          }
        }
      }
    }
  );

  it.each([
    [0, -360],
    [180, 360],
    [0, -180],
    [180, 180],
    [200, -340],
    [210, -240],
    [180, -180],
  ])(
    'writes the ends clear of a ring that starts at %i and turns %i',
    (start, turn) => {
      const layout = layoutAt(
        260,
        { min: 0, max: 100 },
        { sweep: { start, turn } }
      );
      const { center, radius, ring } = layout;
      const steps = Array.from({ length: 181 }, (_, step) => {
        const angle = ((start + (turn * step) / 180) * Math.PI) / 180;
        return [radius, radius - ring].map(distance => ({
          x: center.x + Math.cos(angle) * distance,
          y: center.y - Math.sin(angle) * distance,
        }));
      }).flat();
      for (const tick of layout.ticks.slice(0, 2)) {
        const text = textWidth(tick.text, 12);
        const left =
          tick.x -
          (tick.anchor === 'middle'
            ? text / 2
            : tick.anchor === 'end'
              ? text
              : 0);
        for (const { x, y } of steps) {
          expect(
            x > left && x < left + text && y > tick.y - 9 && y < tick.y
          ).toBe(false);
        }
      }
    }
  );

  it('holds a value off the scale to the nearest end', () => {
    const { pointer } = layoutAt(260, { min: 0, max: 10 });
    expect(pointer(40)).toBe(pointer(10));
    expect(pointer(-40)).toBe(pointer(0));
  });

  it('turns the other way for a sweep that grows', () => {
    const clockwise = layoutAt(260, { min: 0, max: 10 });
    const counter = layoutAt(
      260,
      { min: 0, max: 10 },
      { sweep: { start: -30, turn: 240 } }
    );
    expect(clockwise.arc(0, 10)).toMatch(/A[\d.]+ [\d.]+ 0 0 1/);
    expect(counter.arc(0, 10)).toMatch(/^M[\d. -]+A[\d.]+ [\d.]+ 0 0 0/);
  });
});

describe('placeFigures', () => {
  const sweeps: [string, Sweep][] = [
    ['the usual ring', usual],
    ['a half ring', { start: 180, turn: -180 }],
    ['a quarter ring', { start: 90, turn: -90 }],
    ['a whole turn', { start: 270, turn: -360 }],
  ];
  const cases = sweeps.flatMap(([name, sweep]) =>
    [120, 160, 200, 260].flatMap(width =>
      ['−18', '12,480.5'].map(value => [name, width, value, sweep] as const)
    )
  );

  it.each(cases)(
    'keeps the pointers clear of the figures on %s, %i wide, for %s',
    (_, width, value, sweep) => {
      const layout = layoutAt(width, { min: 0, max: 100 }, { sweep });
      const placed = placeFigures(layout, {
        value,
        unit: ' kPa',
        status: 'High limit crossed',
      });
      // Nothing in the ring is clear of everything: it's written under it.
      if (!placed) return;
      const suffix = textWidth(' kPa', placed.unitSize);
      const half =
        (textWidth(value, placed.size) + (placed.unitY === null ? suffix : 0)) /
        2;
      const boxes = [
        {
          left: placed.x - half,
          right: placed.x + half,
          top: placed.y - placed.size * 0.72,
          bottom: placed.y,
        },
        ...placed.status.map(line => ({
          left: placed.x - placed.statusWidth / 2,
          right: placed.x + placed.statusWidth / 2,
          top: line.y - 10,
          bottom: line.y + 1,
        })),
      ];
      for (let at = 0; at <= 100; at += 2) {
        for (const { x, y } of points(layout.pointer(at, true))) {
          for (const box of boxes) {
            const apart = Math.hypot(
              Math.max(box.left - x, 0, x - box.right),
              Math.max(box.top - y, 0, y - box.bottom)
            );
            expect(apart).toBeGreaterThanOrEqual(4);
          }
        }
      }
    }
  );

  it('puts the words in the ring when there is room, on two lines if need be', () => {
    const layout = layoutAt(260, { min: 0, max: 10 });
    const lines = (status: string) =>
      placeFigures(layout, { value: '5.6', unit: ' bar', status })?.status.map(
        line => line.text
      );
    expect(lines('Normal')).toEqual(['Normal']);
    expect(lines('High limit crossed')).toEqual(['High limit', 'crossed']);
    expect(lines('')).toEqual([]);
  });

  it('gives the unit its own line before it gives the figures up', () => {
    const at = (width: number) =>
      placeFigures(layoutAt(width, { min: 0, max: 10 }, { hasOuter: false }), {
        value: '12,480.5',
        unit: ' kPa',
        status: '',
      });
    expect(at(260)?.unitY).toBeNull();
    expect(at(100)).toBeNull();
    const own = [110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210].map(at);
    expect(own.some(placed => placed !== null && placed.unitY !== null)).toBe(
      true
    );
  });
});

describe('layoutStraight', () => {
  const scale = { min: 0, max: 10 };
  const ticks = gaugeTicks(scale, 5, write);
  const layout = (length: number, given = {}) =>
    layoutStraight({
      length,
      inset: 10,
      reverse: false,
      isUpright: false,
      scale,
      ticks,
      ...given,
    });

  it('runs from one end to the other, or back again', () => {
    expect([0, 5, 10].map(layout(220).place)).toEqual([10, 110, 210]);
    expect([0, 5, 10].map(layout(220, { reverse: true }).place)).toEqual([
      210, 110, 10,
    ]);
    expect(layout(220).place(99)).toBe(210);
  });

  it('drops ticks that would run together, the ends last', () => {
    expect(layout(300).ticks).toHaveLength(5);
    expect(layout(80).ticks.map(tick => tick.text)).toEqual(['0', '10', '5']);
    expect(
      layout(50, { isUpright: true, reverse: true }).ticks.map(
        tick => tick.text
      )
    ).toEqual(['0', '10', '5']);
  });

  it('writes a value once where a formatter rounds two to the same text', () => {
    const rounded = gaugeTicks(scale, 5, value =>
      String(Math.round(value / 5) * 5)
    );
    const texts = layout(400, { ticks: rounded }).ticks.map(tick => tick.text);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('leaves room at the ends for their labels', () => {
    expect(straightInset(ticks, 300)).toBe(10);
    const long = gaugeTicks({ min: 0, max: 2000000 }, 5, write);
    expect(straightInset(long, 300)).toBeCloseTo(
      textWidth('2,000,000', 12) / 2
    );
    expect(straightInset(long, 40)).toBe(10);
  });
});
