/** A valve's wheel: shut it's copper, and open it's brass and a turn on. */
export const Valve = ({
  x = 0,
  y = 0,
  isOpen,
}: {
  x?: number;
  y?: number;
  isOpen: boolean;
}) => (
  <g transform={`translate(${x} ${y})`}>
    <g className={isOpen ? 'valve is-open' : 'valve'}>
      <circle r="22" className="valve-gap" />
      <circle r="19" className="valve-rim" />
      <path d="M-19 0H19M0 -19V19" className="valve-spokes" />
      <circle r="6" className="valve-hub" />
    </g>
  </g>
);
