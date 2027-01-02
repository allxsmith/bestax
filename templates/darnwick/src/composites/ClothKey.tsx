import { SEVERITIES } from '../blocks/skelderby-world';
import { SeverityMark } from './Stitches';
import { useDesk } from './desk';

/** What the cloth's stitches, pins and reds mean. */
export function ClothKey() {
  const { isMoved } = useDesk();
  return (
    <div className="cloth-key is-quiet">
      {SEVERITIES.map(severity => (
        <SeverityMark key={severity} severity={severity} />
      ))}
      <span className="with-mark">
        <svg width="12" height="20" aria-hidden="true">
          <path d="M6 8v12" stroke="currentColor" strokeWidth="1.4" />
          <circle
            cx="6"
            cy="5"
            r="3.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          />
        </svg>
        Due, where it’s close
      </span>
      <span className="with-mark">
        <span className="key-late" />
        Past due
      </span>
      {isMoved && (
        <span className="with-mark">
          <svg width="8" height="20" aria-hidden="true">
            <path
              d="M4 0v20"
              stroke="var(--darnwick-late)"
              strokeWidth="1.8"
              strokeDasharray="4 3.5"
            />
          </svg>
          Where it ended before
        </span>
      )}
      <span className="cloth-key-note">
        A patch is as wide as the days it takes.
      </span>
    </div>
  );
}
