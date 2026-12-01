import { Symbols, type SymbolType } from 'recharts';

interface SwatchProps {
  /** The CSS color it shows. */
  color: string;
  /** Draws only the outline, for a series that's hidden. */
  hollow?: boolean;
  /**
   * Draws this point shape instead of the square, for a chart whose series
   * are told apart by the shape of their marks as well as their color.
   */
  shape?: SymbolType | undefined;
}

/**
 * The small square, or the series' point shape, that shows a series' color in
 * the legend and tooltip.
 */
export function Swatch({ color, hollow = false, shape }: SwatchProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="12"
      height="12"
      viewBox="0 0 12 12"
    >
      {shape ? (
        <Symbols
          cx={6}
          cy={6}
          type={shape}
          size={40}
          fill={hollow ? 'none' : color}
          stroke={color}
          strokeWidth={1.5}
        />
      ) : (
        <rect
          x="1"
          y="1"
          width="10"
          height="10"
          rx="2"
          fill={hollow ? 'none' : color}
          stroke={color}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
