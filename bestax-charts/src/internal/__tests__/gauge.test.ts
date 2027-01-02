import { gaugeState, limitZones, readGauge, type GaugeInput } from '../gauge';

const input: GaugeInput = {
  value: 5,
  min: 0,
  max: 10,
  normalRange: [4, 7],
  limits: [
    { value: 8.5, label: 'High limit' },
    { value: 1.5, label: 'Low limit', when: 'below' },
  ],
  previousValue: undefined,
};

const read = (given: Partial<GaugeInput> = {}) =>
  readGauge({ ...input, ...given });

const keys = (given: Partial<GaugeInput>) =>
  read(given).problems.map(problem => problem.key);

describe('readGauge', () => {
  it('takes good input with nothing to say, its limits lowest first', () => {
    const reading = read();
    expect(reading.problems).toEqual([]);
    expect(reading.scale).toEqual({ min: 0, max: 10 });
    expect(reading.limits).toEqual([
      { value: 1.5, label: 'Low limit', when: 'below', color: 'danger' },
      { value: 8.5, label: 'High limit', when: 'above', color: 'danger' },
    ]);
  });

  it.each([
    [10, 10],
    [10, 0],
    [NaN, 10],
    [0, Infinity],
  ])('has no scale for a min of %s and a max of %s', (min, max) => {
    const reading = read({ min, max });
    expect(reading.scale).toBeNull();
    expect(reading.problems.map(problem => problem.key)).toEqual([
      'Gauge:scale',
    ]);
  });

  it('reads no value quietly, and one that is not a number out loud', () => {
    expect(read({ value: null }).value).toBeNull();
    expect(keys({ value: null })).toEqual([]);
    expect(keys({ value: undefined })).toEqual([]);
    for (const value of [NaN, Infinity, -Infinity]) {
      expect(read({ value }).value).toBeNull();
      expect(keys({ value })).toEqual(['Gauge:value']);
      expect(read({ previousValue: value }).previousValue).toBeNull();
      expect(keys({ previousValue: value })).toEqual(['Gauge:previousValue']);
    }
  });

  it('turns a reversed normal range round, and leaves out one of no numbers', () => {
    expect(read({ normalRange: [7, 4] }).normalRange).toEqual([4, 7]);
    expect(keys({ normalRange: [7, 4] })).toEqual(['Gauge:normalRange-order']);
    expect(read({ normalRange: [4, NaN] }).normalRange).toBeNull();
    expect(keys({ normalRange: [4, NaN] })).toEqual(['Gauge:normalRange']);
    expect(keys({ normalRange: [NaN, 4] })).toEqual(['Gauge:normalRange']);
  });

  it('keeps a range or a limit off the scale for the status, and says so', () => {
    expect(keys({ normalRange: [12, 14] })).toEqual([
      'Gauge:normalRange-off-scale',
    ]);
    expect(keys({ normalRange: [-4, -2] })).toEqual([
      'Gauge:normalRange-off-scale',
    ]);
    // One that's partly on the scale is drawn as far as the scale goes.
    expect(keys({ normalRange: [8, 14] })).toEqual([]);
    const limits = [{ value: 12, label: 'High limit' }];
    expect(keys({ limits })).toEqual(['Gauge:limit-off-scale']);
    expect(gaugeState(read({ limits, value: 13 }))).toMatchObject({
      kind: 'limit',
    });
    expect(
      keys({ limits: [{ value: -1, label: 'Low limit', when: 'below' }] })
    ).toEqual(['Gauge:limit-off-scale']);
  });

  it('leaves out a limit that is not a number', () => {
    const limits = [
      { value: NaN, label: 'Broken' },
      { value: 8, label: 'High limit' },
    ];
    expect(read({ limits }).limits.map(limit => limit.label)).toEqual([
      'High limit',
    ]);
    expect(keys({ limits })).toEqual(['Gauge:limit']);
  });
});

describe('gaugeState', () => {
  const kind = (given: Partial<GaugeInput>) =>
    gaugeState(read(given))?.kind ?? null;

  it.each([
    [null, 'empty'],
    [1.4, 'limit'],
    [1.5, 'below'],
    [3.9, 'below'],
    [4, 'normal'],
    [7, 'normal'],
    [7.1, 'above'],
    [8.5, 'above'],
    [8.6, 'limit'],
  ])('reads %s as %s', (value, expected) => {
    expect(kind({ value })).toBe(expected);
  });

  it('gives the farthest limit crossed on either side', () => {
    const limits = [
      { value: 9, label: 'Trip' },
      { value: 8, label: 'Warning' },
      { value: 2, label: 'Low warning', when: 'below' as const },
      { value: 1, label: 'Low trip', when: 'below' as const },
    ];
    const label = (value: number) => {
      const state = gaugeState(read({ limits, value }));
      return state?.kind === 'limit' ? state.limit.label : null;
    };
    expect(label(8.5)).toBe('Warning');
    expect(label(9.5)).toBe('Trip');
    expect(label(1.5)).toBe('Low warning');
    expect(label(0.5)).toBe('Low trip');
  });

  it('says a reading is off the scale where nothing says more', () => {
    const bare = { normalRange: undefined, limits: [] };
    expect(kind({ ...bare, value: 11 })).toBe('aboveScale');
    expect(kind({ ...bare, value: -1 })).toBe('belowScale');
    expect(kind({ ...bare, value: 5 })).toBeNull();
    expect(kind({ value: 11, limits: [] })).toBe('above');
  });

  it('claims no more than within limits without a normal range', () => {
    expect(kind({ normalRange: undefined })).toBe('withinLimits');
  });
});

describe('limitZones', () => {
  it('runs each stretch to the next limit on its side, or the end', () => {
    const zones = limitZones(
      read({
        limits: [
          { value: 8, label: 'Warning' },
          { value: 9, label: 'Trip' },
          { value: 2, label: 'Low warning', when: 'below' },
          { value: 1, label: 'Low trip', when: 'below' },
          { value: 20, label: 'Off the scale' },
        ],
      })
    );
    expect(zones.map(({ limit, from, to }) => [limit.label, from, to])).toEqual(
      [
        ['Low trip', 0, 1],
        ['Low warning', 1, 2],
        ['Warning', 8, 9],
        ['Trip', 9, 10],
      ]
    );
  });

  it('has none without a scale', () => {
    expect(limitZones(read({ min: 1, max: 1 }))).toEqual([]);
  });
});
