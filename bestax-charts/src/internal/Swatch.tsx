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
  /**
   * Draws the swatch in two halves, the upper in the first color and the
   * lower in the second, for a series drawn in two colors. Plain fills, so
   * the swatch needs nothing the chart's own svg defines.
   */
  split?: [string, string] | undefined;
  /**
   * How opaque the swatch's fill is, its edge kept solid, for a value the
   * chart draws faint, such as a band.
   */
  fillOpacity?: number | undefined;
}

/**
 * The small square, or the series' point shape, that shows a series' color in
 * the legend and tooltip.
 */
export function Swatch({
  color,
  hollow = false,
  shape,
  split,
  fillOpacity,
}: SwatchProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="12"
      height="12"
      viewBox="0 0 12 12"
    >
      {split && !hollow ? (
        <>
          <rect x="1" y="1" width="10" height="5" fill={split[0]} />
          <rect x="1" y="6" width="10" height="5" fill={split[1]} />
        </>
      ) : shape ? (
        <Symbols
          cx={6}
          cy={6}
          type={shape}
          size={40}
          fill={hollow ? 'none' : color}
          fillOpacity={fillOpacity}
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
          fillOpacity={fillOpacity}
          stroke={color}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
