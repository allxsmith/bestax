import { useId } from 'react';

const TOP = 24;
const BOTTOM = 102;

/** The bucket under the tap, filled as far as `fill`, from 0 to 1. */
export function Bucket({
  fill,
  isPouring = false,
}: {
  fill: number;
  isPouring?: boolean;
}) {
  const clipId = useId();
  return (
    <svg viewBox="0 0 150 110" className="bucket" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <path d="M24 20H126L114 100H36Z" />
        </clipPath>
      </defs>
      <path d="M24 20H126L114 100H36Z" fill="var(--enamel)" />
      <g clipPath={`url(#${clipId})`}>
        {isPouring && (
          <rect x="68" y="-1" width="14" height="110" className="pour" />
        )}
        <path
          d="M20 0q14 -5 28 0t28 0t28 0t28 0V90H20Z"
          className="bucket-water"
          style={{
            transform: `translateY(${BOTTOM - (BOTTOM - TOP) * fill}px)`,
          }}
        />
      </g>
      {isPouring && (
        <rect x="68" y="-36" width="14" height="57" className="pour" />
      )}
      <path
        d="M24 20H126L114 100H36Z"
        fill="none"
        stroke="var(--steel)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M20 20H130"
        stroke="var(--copper-dark)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M26 22Q75 74 124 22"
        fill="none"
        stroke="var(--steel)"
        strokeWidth="3"
        opacity=".7"
      />
    </svg>
  );
}
