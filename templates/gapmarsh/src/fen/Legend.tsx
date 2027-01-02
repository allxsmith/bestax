import { Gate } from './shapes.tsx';

const Planks = ({ look }: { look: 'used' | 'idle' | 'under' }) => (
  <svg
    viewBox="0 0 38 14"
    className={`legend-way way is-${look}`}
    aria-hidden="true"
  >
    {look === 'under' ? (
      <path
        className="way-sunk"
        d="M0 7H38"
        strokeWidth="6"
        strokeDasharray="5 9"
      />
    ) : (
      <g className="way-planks">
        <path
          d="M0 7H38"
          strokeWidth={look === 'used' ? 11 : 9}
          strokeDasharray="5 3"
        />
      </g>
    )}
  </svg>
);

/** What the map's signs mean. */
export const Legend = () => (
  <ul className="legend" aria-label="What the map’s signs mean">
    <li>
      <Gate />
      Open. Press to close it
    </li>
    <li>
      <Gate isClosed />
      Closed
    </li>
    <li>
      <Planks look="used" />A way in. Wider carries more
    </li>
    <li>
      <Planks look="idle" />
      Leads to no data
    </li>
    <li>
      <Planks look="under" />
      Under water
    </li>
  </ul>
);
