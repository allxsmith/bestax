import { classNames } from '@allxsmith/bestax-bulma';
import { SEVERITIES, type Severity } from '../blocks/skelderby-world';

/** The pattern a severity is stitched in, on thread or on what's late. */
export const stitch = (severity: Severity, isLate = false) =>
  `url(#stitch-${severity.toLowerCase()}${isLate ? '-late' : ''})`;

const SEWN: Record<
  Severity,
  { width: number; height: number; d: string; isDot?: boolean }
> = {
  Urgent: { width: 10, height: 10, d: 'M0 0L10 10M10 0L0 10' },
  High: { width: 11, height: 11, d: 'M5.5 2v7M2 5.5h7' },
  Medium: { width: 13, height: 10, d: 'M1 2.5h7M-2 7.5h4M7.5 7.5h7' },
  // Two dots: round caps on lines with no length.
  Low: { width: 12, height: 12, d: 'M3 3h0M9 9h0', isDot: true },
};

/**
 * One stitch for each severity, so telling them apart never rests on color.
 * On the page once, and every patch and swatch fills itself from it.
 */
export function StitchPatterns() {
  return (
    <svg className="stitch-patterns" width="0" height="0" aria-hidden="true">
      <defs>
        {SEVERITIES.flatMap(severity =>
          [false, true].map(isLate => {
            const { width, height, d, isDot } = SEWN[severity];
            return (
              <pattern
                key={`${severity}${isLate}`}
                id={`stitch-${severity.toLowerCase()}${isLate ? '-late' : ''}`}
                width={width}
                height={height}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={d}
                  fill="none"
                  stroke={
                    isLate
                      ? 'var(--darnwick-on-late)'
                      : 'var(--darnwick-on-thread)'
                  }
                  strokeWidth={isDot ? 2.2 : 1.5}
                  strokeLinecap="round"
                  opacity=".7"
                />
              </pattern>
            );
          })
        )}
      </defs>
    </svg>
  );
}

/** A small square of a severity's stitch. */
export const Swatch = ({
  severity,
  size = 20,
}: {
  severity: Severity;
  size?: number;
}) => (
  <svg
    className="swatch"
    width={size}
    height={size}
    viewBox="0 0 26 26"
    aria-hidden="true"
  >
    <rect width="26" height="26" rx="2" fill="var(--darnwick-thread)" />
    <rect width="26" height="26" rx="2" fill={stitch(severity)} />
  </svg>
);

/** A severity as its stitch and its word. */
export const SeverityMark = ({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
}) => (
  <span className={classNames('with-mark', className)}>
    <Swatch severity={severity} />
    {severity}
  </span>
);
