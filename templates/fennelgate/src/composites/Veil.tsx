import { usePlotArea, useXAxisScale, ZIndexLayer } from 'recharts';

/**
 * Fades what a chart draws from a category on, up to its right edge: the part
 * that's expected rather than known. Drawn by the chart's own scale, since a
 * series has one opacity along its whole length.
 */
export function Veil({
  from,
  position = 'start',
}: {
  from: string;
  /** Where in the category it begins: at a bar's left, or on a point. */
  position?: 'start' | 'middle';
}) {
  const across = useXAxisScale();
  const plot = usePlotArea();
  const left = across?.(from, { position });
  if (left === undefined || !plot) return null;
  return (
    <ZIndexLayer zIndex={350}>
      <rect
        className="veil"
        x={left}
        y={plot.y}
        width={Math.max(0, plot.x + plot.width - left)}
        height={plot.height}
        pointerEvents="none"
      />
    </ZIndexLayer>
  );
}
