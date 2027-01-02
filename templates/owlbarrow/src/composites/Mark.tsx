/** Owlbarrow's mark: an owl looking over a hill. */
export const Mark = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="11" fill="#2c1420" />
    <path
      d="M0 29V33Q20 14 40 33V29Q40 40 29 40H11Q0 40 0 29Z"
      fill="#cf6b45"
    />
    <path
      d="M9 8q5 1 7 4h8q2-3 7-4l-1 7q3 5 0 10H10q-3-5 0-10Z"
      fill="#f2d7b3"
    />
    {[15.5, 24.5].map(x => (
      <g key={x}>
        <circle
          cx={x}
          cy="18"
          r="4"
          fill="#ffd978"
          stroke="#2c1420"
          strokeWidth="1.5"
        />
        <circle cx={x} cy="18" r="1.7" fill="#2c1420" />
      </g>
    ))}
    <path d="M18.3 21.5h3.4L20 25Z" fill="#d98a2b" />
  </svg>
);

/** The owl, sitting where nobody could see. */
export const Owl = ({ size }: { size: number }) => (
  <svg
    width={size}
    height={size * 1.18}
    viewBox="0 0 74 88"
    aria-hidden="true"
    className="owl"
  >
    <path
      d="M14 20L12 5Q22 7 28 13H46Q52 7 62 5L60 20Q68 32 67 52Q66 80 37 82Q8 80 7 52Q6 32 14 20Z"
      fill="#5a3844"
    />
    <path d="M20 46Q22 74 37 78Q52 74 54 46Z" fill="#d9a877" />
    {[52, 60, 68].map((y, row) => (
      <path
        key={y}
        d={`M${26 + row * 2} ${y}q5 5 10 0M38 ${y}q5 5 ${10 - row * 2} 0`}
        stroke="#3a2430"
        strokeWidth="2"
        fill="none"
      />
    ))}
    <path
      d="M7 42Q3 62 15 74Q20 58 17 42ZM67 42Q71 62 59 74Q54 58 57 42Z"
      fill="#7a4d55"
    />
    {[25, 49].map(x => (
      <g key={x}>
        <circle cx={x} cy="31" r="12" fill="#f2d7b3" />
        <circle cx={x} cy="31" r="8" fill="#ffd978" />
        <circle cx={x + 1.5} cy="31.5" r="4.4" fill="#1a0e16" />
        <circle cx={x + 3} cy="30" r="1.4" fill="#fff" />
      </g>
    ))}
    <path d="M33.5 37L37 46L40.5 37Z" fill="#d98a2b" />
    <path
      d="M26 81v5M31 82v5M43 82v5M48 81v5"
      stroke="#d98a2b"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
  </svg>
);
