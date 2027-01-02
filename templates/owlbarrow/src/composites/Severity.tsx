import { SEVERITIES, type Severity } from '../blocks/skelderby-world';

const BARS = [6, 9, 12, 15];

/** How severe it is, in a word and in bars. */
export const SeverityMark = ({ severity }: { severity: Severity }) => (
  <span className="with-mark">
    <span className="severity" aria-hidden="true">
      {BARS.map((height, place) => (
        <span
          key={height}
          style={{ height }}
          className={
            place < BARS.length - SEVERITIES.indexOf(severity)
              ? 'is-on'
              : undefined
          }
        />
      ))}
    </span>
    {severity}
  </span>
);
