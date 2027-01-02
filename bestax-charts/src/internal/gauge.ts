import type { ChartColor } from './colors';

/** A limit as a gauge is given it. */
export interface GaugeLimitInput {
  value: number;
  label: string;
  when?: 'above' | 'below' | undefined;
  color?: ChartColor | undefined;
}

/** A limit a gauge can use: a number, with its side settled. */
export interface ReadLimit {
  value: number;
  label: string;
  when: 'above' | 'below';
  color: ChartColor;
}

/** What a gauge is given to show. */
export interface GaugeInput {
  value: number | null | undefined;
  min: number;
  max: number;
  normalRange: readonly [number, number] | undefined;
  limits: readonly GaugeLimitInput[];
  previousValue: number | null | undefined;
}

/** Something wrong with what a gauge was given, to say in development. */
export interface GaugeProblem {
  key: string;
  message: string;
}

/** What a gauge draws: its input with everything it can't draw left out. */
export interface GaugeReading {
  /** The scale's ends, or nothing where `min` isn't below `max`. */
  scale: { min: number; max: number } | null;
  /** The reading, or nothing for none. */
  value: number | null;
  previousValue: number | null;
  /** The normal range, its low end first. */
  normalRange: [number, number] | null;
  /** The limits that are numbers, lowest first. */
  limits: ReadLimit[];
  problems: GaugeProblem[];
}

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * Settles what a gauge was given. A number that isn't finite is left out, a
 * normal range written high end first is turned round, and a scale whose
 * `min` isn't below its `max` is no scale at all. A limit or a range off the
 * scale is kept, since it still says what the reading is, but has no place on
 * the drawing.
 */
export function readGauge({
  value,
  min,
  max,
  normalRange,
  limits,
  previousValue,
}: GaugeInput): GaugeReading {
  const problems: GaugeProblem[] = [];
  const problem = (key: string, message: string) => {
    problems.push({
      key: `Gauge:${key}`,
      message: `[bestax-charts] <Gauge> ${message}`,
    });
  };

  const scale = finite(min) && finite(max) && min < max ? { min, max } : null;
  if (!scale) {
    problem(
      'scale',
      `needs a min below its max, and was given min ${min} and max ${max}. ` +
        'It draws no pointer, ticks or limits.'
    );
  }

  const number = (key: string, given: number | null | undefined) => {
    if (given == null) return null;
    if (finite(given)) return given;
    problem(key, `was given a ${key} that isn't a finite number: ${given}.`);
    return null;
  };
  const reading = number('value', value);
  const previous = number('previousValue', previousValue);

  let range: [number, number] | null = null;
  if (normalRange) {
    const [low, high] = normalRange;
    if (!finite(low) || !finite(high)) {
      problem(
        'normalRange',
        `needs two finite numbers for normalRange, and was given ${low} and ` +
          `${high}. It draws no normal range.`
      );
    } else {
      range = low <= high ? [low, high] : [high, low];
      if (low > high) {
        problem(
          'normalRange-order',
          `was given a normalRange with its high end first, ${low} and ` +
            `${high}. Put the low end first.`
        );
      }
      if (scale && (range[0] > scale.max || range[1] < scale.min)) {
        problem(
          'normalRange-off-scale',
          `was given a normalRange that is off its scale of ${scale.min} to ` +
            `${scale.max}, so it isn't drawn.`
        );
      }
    }
  }

  const read: ReadLimit[] = [];
  for (const limit of limits) {
    if (!finite(limit.value)) {
      problem(
        'limit',
        `was given a limit, "${limit.label}", whose value isn't a finite ` +
          `number: ${limit.value}. It's left out.`
      );
      continue;
    }
    if (scale && (limit.value < scale.min || limit.value > scale.max)) {
      problem(
        'limit-off-scale',
        `was given a limit, "${limit.label}", that is off its scale of ` +
          `${scale.min} to ${scale.max}, so it isn't drawn.`
      );
    }
    read.push({
      value: limit.value,
      label: limit.label,
      when: limit.when === 'below' ? 'below' : 'above',
      color: limit.color ?? 'danger',
    });
  }
  read.sort((a, b) => a.value - b.value);

  return {
    scale,
    value: reading,
    previousValue: previous,
    normalRange: range,
    limits: read,
    problems,
  };
}

/** What a gauge's reading comes to. */
export type GaugeState =
  | { kind: 'empty' }
  | { kind: 'limit'; limit: ReadLimit }
  | { kind: 'above' | 'below' | 'aboveScale' | 'belowScale' }
  | { kind: 'normal' | 'withinLimits' };

/**
 * What a reading comes to: the farthest limit it's past, else outside the
 * normal range, else off the scale, else normal, or within its limits where
 * there's no normal range. Nothing for a gauge with neither. A reading at a
 * limit, or at an end of the normal range, isn't past it.
 */
export function gaugeState({
  value,
  scale,
  normalRange,
  limits,
}: GaugeReading): GaugeState | null {
  if (value === null) return { kind: 'empty' };
  // Lowest first, so the last one above and the first one below are the
  // farthest the reading is past.
  const above = limits.filter(l => l.when === 'above' && value > l.value);
  const below = limits.filter(l => l.when === 'below' && value < l.value);
  const limit = above[above.length - 1] ?? below[0];
  if (limit) return { kind: 'limit', limit };
  if (normalRange && value > normalRange[1]) return { kind: 'above' };
  if (normalRange && value < normalRange[0]) return { kind: 'below' };
  if (scale && value > scale.max) return { kind: 'aboveScale' };
  if (scale && value < scale.min) return { kind: 'belowScale' };
  if (normalRange) return { kind: 'normal' };
  return limits.length > 0 ? { kind: 'withinLimits' } : null;
}

/** The stretch of the scale past a limit, as far as the next one. */
export interface LimitZone {
  limit: ReadLimit;
  from: number;
  to: number;
}

/**
 * The stretch past each limit that's on the scale, each as far as the next
 * limit on its side, so two limits' stretches don't overlap.
 */
export function limitZones({ scale, limits }: GaugeReading): LimitZone[] {
  if (!scale) return [];
  const drawn = limits.filter(
    limit => limit.value >= scale.min && limit.value <= scale.max
  );
  return drawn.map(limit => {
    const side = drawn.filter(other => other.when === limit.when);
    const at = side.indexOf(limit);
    return limit.when === 'above'
      ? { limit, from: limit.value, to: side[at + 1]?.value ?? scale.max }
      : { limit, from: side[at - 1]?.value ?? scale.min, to: limit.value };
  });
}
