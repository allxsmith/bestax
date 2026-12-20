import { useMemo } from 'react';
import encodeQR from 'qr';

// A link as a QR code: an SVG of its dark modules on white, with the
// four-module quiet zone scanners need inside it. It stays black on white
// in both color schemes, since a scanner reads dark on light, so its two
// colors are fixed rather than Bulma's, which flip in the dark. The label
// names it for screen readers, and the text beside it is the alternative,
// so the drawing itself says nothing.
export function QrCode({
  value,
  label,
  size = 168,
  ...rest
}: {
  value: string;
  label: string;
  size?: number;
  'data-testid'?: string;
}) {
  // The matrix, and one path of a unit square per dark module.
  const { modules, path } = useMemo(() => {
    const matrix = encodeQR(value, 'raw', { border: 4 });
    return {
      modules: matrix.length,
      path: matrix
        .flatMap((row, y) =>
          row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))
        )
        .join(''),
    };
  }, [value]);
  // Whole pixels per module, so every module is the same width on a screen
  // of any density: the size is rounded to a multiple of the module count.
  const pixels = Math.max(1, Math.round(size / modules)) * modules;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${modules} ${modules}`}
      width={pixels}
      height={pixels}
      shapeRendering="crispEdges"
      {...rest}
    >
      <rect width={modules} height={modules} fill="white" />
      <path d={path} fill="black" />
    </svg>
  );
}
