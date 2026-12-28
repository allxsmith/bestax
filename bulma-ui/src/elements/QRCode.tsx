import React, { forwardRef, useEffect, useMemo } from 'react';
import { classNames } from '../helpers/classNames';
import { warnOnce } from '../helpers/devWarnings';
import { useBulmaClasses, BulmaClassesProps } from '../helpers/useBulmaClasses';
import { encodeQR } from './qrEncoder';

/** Light modules a scanner needs on every side of a code. */
const QUIET_ZONE = 4;

const validErrorCorrections = ['L', 'M', 'Q', 'H'] as const;

/** The QRCode component's own props, without its name. */
export interface QRCodeOwnProps extends Omit<
  BulmaClassesProps,
  'color' | 'backgroundColor'
> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * The text the code holds, usually a link. It's encoded as UTF-8, so
   * accents and emoji work, up to 2,953 bytes at `errorCorrection` `L` and
   * 2,331 at the default `M`. Far less scans well from a screen, so keep it
   * short. With an empty value, or one too long for any code, the component
   * renders nothing rather than throw, and too long also warns in
   * development. The code is drawn on the page, so a secret, such as a
   * two-factor setup link, goes to no outside service. Keep it out of your
   * own logs too.
   */
  value: string;
  /**
   * How wide and tall to draw it in pixels, with the white margin included.
   * It stands in for the `width` and `height` of an `<svg>`, which this
   * doesn't take.
   * Each module, one of the code's small squares, gets the nearest whole
   * number of pixels, so the code comes out near `size` rather than exactly
   * at it: a few pixels off for a short link, and up to a third larger or
   * smaller for a long value, which has many more modules. Give a long value
   * more room. One with too little is drawn at a pixel a module, which few
   * cameras can read, and warns in development. It doesn't shrink to fit a
   * narrow container.
   */
  size?: number | undefined;
  /**
   * How much of the code can be dirty or covered and still scan: about 7%
   * with `L`, 15% with `M`, 25% with `Q` and 30% with `H`. A higher level
   * holds less and makes smaller modules. `M` suits a screen; go up for
   * print that will get worn.
   */
  errorCorrection?: (typeof validErrorCorrections)[number] | undefined;
}

/** Names a QRCode by the text of another element. */
export interface QRCodeLabelledBy {
  /** The id of the element whose text names the code, in place of `label`. */
  'aria-labelledby': string;
  /**
   * Not with `aria-labelledby`, which already names the code. Declared so
   * the two can't be passed together.
   */
  label?: undefined;
}

/** Names a QRCode with `label`, the usual way. */
export interface QRCodeLabel {
  /**
   * What the code is for, such as "QR code to set up your authenticator
   * app". Required, or `aria-labelledby` in its place, since a picture has no
   * text for assistive tech to announce. It isn't shown: put the link or the
   * setup key beside the code as text too, for anyone who can't scan it. A
   * blank one warns in development.
   */
  label: string;
  /** Not with `label`. Declared so the two can't be passed together. */
  'aria-labelledby'?: undefined;
}

/**
 * How a QRCode gets its name: `label`, or `aria-labelledby` in its place.
 * `QRCodeLabel` comes last because TypeScript names the union's last member
 * when neither is given.
 */
export type QRCodeName = QRCodeLabelledBy | QRCodeLabel;

/**
 * Props for the QRCode component. The helper props, the other attributes and
 * the `ref` land on its `<svg>`.
 *
 * @extraProp {React.Ref<SVGSVGElement>} [ref] - Ref forwarded to the `<svg>`. It's `null` while there's no code to draw.
 */
export type QRCodeProps = QRCodeOwnProps &
  QRCodeName &
  Omit<
    React.SVGAttributes<SVGSVGElement>,
    | keyof QRCodeOwnProps
    | 'aria-label'
    | 'aria-labelledby'
    | 'children'
    | 'color'
    | 'dangerouslySetInnerHTML'
    | 'fill'
    | 'height'
    | 'role'
    | 'shapeRendering'
    | 'viewBox'
    | 'width'
  >;

/**
 * The `QRCode` component draws a link or other text as a QR code for a phone's camera to read.
 *
 * It's an SVG with the white margin a scanner needs, and stays black on white
 * in both color schemes, since scanners expect dark on light. It draws the
 * code itself, with no other package, and renders on the server.
 *
 * @function
 * @param {QRCodeProps} props - Props for the QRCode component.
 * @param {React.Ref<SVGSVGElement>} ref - Forwarded ref to the `<svg>`.
 * @returns {JSX.Element | null} The rendered code, or `null` with nothing to draw.
 *
 * @example
 * <QRCode value="https://bestax.io" label="QR code to open bestax.io" />
 */
export const QRCode = forwardRef<SVGSVGElement, QRCodeProps>(
  (
    { className, value, label, size = 168, errorCorrection = 'M', ...props },
    ref
  ) => {
    const { bulmaHelperClasses, rest } = useBulmaClasses(props);

    // Untyped callers can pass anything, and a bad value or level draws
    // nothing or the default rather than throwing.
    const text = String(value ?? '');
    const level = validErrorCorrections.includes(errorCorrection)
      ? errorCorrection
      : 'M';

    const code = useMemo(() => {
      const matrix = text ? encodeQR(text, level) : null;
      return (
        matrix && {
          modules: matrix.length + 2 * QUIET_ZONE,
          // One path, with a rectangle for each run of dark modules in a row.
          path: matrix
            .map((row, y) =>
              Array.from(row.join('').matchAll(/1+/g), run => {
                const width = run[0].length;
                const x = (run.index as number) + QUIET_ZONE;
                return `M${x} ${y + QUIET_ZONE}h${width}v1h-${width}z`;
              }).join('')
            )
            .join(''),
        }
      );
    }, [text, level]);

    // The types ask for `label` as a string, and an untyped caller may still
    // reach for the attribute, or pass something else.
    const name = label || (rest as React.AriaAttributes)['aria-label'];
    const unnamed = !String(name || rest['aria-labelledby'] || '').trim();
    const tooLong = text !== '' && !code;
    const modules = code?.modules ?? 1;
    // What isn't a size gets the default.
    const scale = Math.max(
      1,
      Math.round((size > 0 && size < Infinity ? size : 168) / modules)
    );
    const tooSmall = code !== null && scale === 1;
    useEffect(() => {
      if (unnamed) {
        warnOnce(
          'QRCode:unnamed',
          '[bestax-bulma] <QRCode> has no accessible name. Pass label, ' +
            'saying what the code is for, so a screen reader has something ' +
            'to announce.'
        );
      }
      if (tooLong) {
        // The value may be a secret, so it stays out of the message.
        warnOnce(
          'QRCode:too-long',
          '[bestax-bulma] <QRCode> was given a value too long for a QR code, ' +
            'so it renders nothing. Shorten it, such as with a link to the ' +
            'rest, or lower errorCorrection.'
        );
      }
      if (tooSmall) {
        warnOnce(
          'QRCode:too-small',
          '[bestax-bulma] <QRCode> has room for only one pixel a module, ' +
            'which few cameras can read. Give it a larger size, or a ' +
            'shorter value.'
        );
      }
    }, [unnamed, tooLong, tooSmall]);

    if (!code) return null;

    const pixels = scale * modules;

    return (
      <svg
        ref={ref}
        className={classNames(bulmaHelperClasses, className) || undefined}
        {...rest}
        role="img"
        aria-label={name}
        viewBox={`0 0 ${modules} ${modules}`}
        width={pixels}
        height={pixels}
        // Bulma counts padding as part of an element's width, which would
        // squeeze the code to a part of a pixel a module. This puts it, and a
        // border, outside.
        style={{ boxSizing: 'content-box', ...rest.style }}
        shapeRendering="crispEdges"
      >
        {/* A stroke, passed in or from the page's CSS for its icons, would
            thicken the dark modules over the light ones. */}
        <rect width={modules} height={modules} fill="white" stroke="none" />
        <path d={code.path} fill="black" stroke="none" />
      </svg>
    );
  }
);

QRCode.displayName = 'QRCode';

export default QRCode;
