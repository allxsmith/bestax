// A KPI tile: one figure on a dashboard, in a box. Its label, the figure, the
// change since last time and a note, with an icon on a tint beside the label,
// or a Live tag for a figure that moves, and room at its foot for a sparkline
// or a progress bar.
import {
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  Badge,
  Box,
  Flex,
  Icon,
  NumberFormatter,
  Skeleton,
  Span,
  Stat,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../pale-tones';
import '@fortawesome/fontawesome-free/css/all.min.css';

type Tone = 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface KpiTileProps extends Omit<
  ComponentProps<typeof Box>,
  'children' | 'color'
> {
  /** What the figure is. */
  label: string;
  /**
   * The figure: a number, which `format` writes, or text of your own. It
   * keeps to one line: where the tile is narrower than the figure at its
   * size, it takes the size that fits, down to just over the label's size, and
   * a figure that would need smaller wraps.
   */
  value: ReactNode;
  /** `Intl.NumberFormat` options for a number `value`. */
  format?: Intl.NumberFormatOptions;
  /** The locale to write numbers in. Left out, the page's `LocaleProvider`'s. */
  locale?: string;
  /** The change since last time, as Stat takes it: a fraction, unless `changeFormat` says. */
  change?: number;
  changeFormat?: Intl.NumberFormatOptions;
  /** The change's color, for one where up is bad news, such as churn. */
  changeColor?: Tone;
  /** A short note under the figure, such as "vs November". */
  description?: ReactNode;
  /** A Font Awesome name for the icon beside the label. A phone leaves it out. */
  icon?: string;
  /** The icon's tint. */
  color?: Tone;
  /**
   * A Live tag in the icon's place, for a figure the clock moves. On a phone
   * it takes a line of its own under the figure, so the label keeps its line.
   */
  live?: boolean;
  /** A skeleton in place of the figure, while it loads. */
  loading?: boolean;
  /** The figure's size, a step of Stat's. A phone's two tiles to a row take `small`. */
  size?: 'small' | 'medium' | 'large';
  /**
   * What goes at the tile's foot: a sparkline, a progress bar. The tile fills
   * its cell, so in a row of tiles each foot ends on one line.
   */
  children?: ReactNode;
}

/**
 * The smallest a figure goes to keep its line, in rem: still larger than its
 * label, and larger again for a reader who enlarges the page's text.
 */
const SMALLEST = 0.875;

/**
 * Keeps the figure on one line. Stat lets a figure too wide for its box
 * break anywhere, mid-number, so here it can't wrap, and where the tile is
 * narrower than the figure at its size, it takes the size that fits, down to
 * `SMALLEST`. A figure that would need smaller wraps as Stat wraps one, so
 * text a reader enlarges stays enlarged. The line keeps its
 * height, so the notes and the foot under it stay where a neighbor's are. It
 * fits again whenever the figure's room or its text changes width: a new
 * width, value, format or locale, or a web font loading.
 */
function useFigureFits(size: KpiTileProps['size'], loading: boolean) {
  const figureRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = figureRef.current;
    const words = textRef.current;
    if (!element || !words) return;
    const fit = () => {
      element.style.whiteSpace = 'nowrap';
      element.style.fontSize = '';
      element.style.lineHeight = '';
      const style = getComputedStyle(element);
      const room =
        element.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      let needs = words.getBoundingClientRect().width;
      if (room <= 0 || needs <= room) return;
      const natural = parseFloat(style.fontSize);
      const rem = parseFloat(
        getComputedStyle(document.documentElement).fontSize
      );
      if ((natural * room) / needs < SMALLEST * rem) {
        element.style.whiteSpace = 'normal';
        return;
      }
      element.style.lineHeight = style.lineHeight;
      // Text widens with its size, nearly in step, so a step or two lands
      // inside the room.
      let next = natural;
      for (let step = 0; step < 3 && needs > room; step += 1) {
        next = Math.floor((next * room * 10) / needs) / 10;
        element.style.fontSize = `${next}px`;
        needs = words.getBoundingClientRect().width;
      }
    };
    fit();
    // Without ResizeObserver, as in a test's jsdom, the figure keeps the
    // size it was given.
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    observer.observe(words);
    // A wrapped figure fills its room whatever its text, so narrower text
    // leaves both boxes as they were. New text and a font loading fit it
    // again too.
    const text = new MutationObserver(fit);
    text.observe(words, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      text.disconnect();
      fonts?.removeEventListener('loadingdone', fit);
    };
  }, [size, loading]);
  return { figureRef, textRef };
}

/** The Live tag: a pulsing dot and the word. */
function LiveTag() {
  return (
    <PaleTag color="success" isRounded>
      <Badge dot pulse color="success" mr="2" />
      Live
    </PaleTag>
  );
}

export function KpiTile({
  label,
  value,
  format,
  locale,
  change,
  changeFormat,
  changeColor,
  description,
  icon,
  color = 'primary',
  live = false,
  loading = false,
  size,
  children,
  ...box
}: KpiTileProps) {
  const { figureRef, textRef } = useFigureFits(size, loading);
  // The icon or the Live tag shares the label's line alone, so the figure and
  // the notes under it keep the tile's width. On a phone, two tiles to a row,
  // the icon steps aside and the Live tag moves under the figure, in a line
  // of its own, so the label isn't squeezed onto two lines. The tag's padding
  // makes it as tall as the icon, 2rem, so a row's figures start level. The
  // label's line sets a small font, so the icon sets its glyph's size back.
  const corner = live ? (
    // Assistive tech hears "Live" from the note, at every width.
    <Flex py="1" flexShrink="0" displayMobile="none" aria-hidden="true">
      <LiveTag />
    </Flex>
  ) : (
    icon && (
      <Icon
        name={icon}
        size="medium"
        textSize="6"
        bgColor={color}
        backgroundColorShade="soft"
        textColor={color}
        colorShade="bold"
        radius="normal"
        flexShrink="0"
        displayMobile="none"
      />
    )
  );
  const described =
    description !== undefined &&
    description !== null &&
    description !== false &&
    description !== '';
  const note = live ? (
    <>
      <Span
        display="block"
        visibilityTablet="sr-only"
        mb={described ? '1' : '0'}
      >
        <LiveTag />
      </Span>
      {description}
    </>
  ) : (
    description
  );
  // The tile fills its cell, so the tiles in a row are one height, and the
  // figure grows to push what goes under it to the foot, so a row's
  // sparklines end on one line. The column is a Flex of its own, so a
  // display prop given to the tile doesn't undo it.
  return (
    <Box p="4" mb="0" fullHeight {...box}>
      <Flex flexDirection="column" fullHeight>
        <Stat
          locale={locale}
          change={change}
          changeFormat={changeFormat}
          changeColor={changeColor}
          description={note}
          loading={loading}
          size={size}
          flexGrow="1"
        >
          <Stat.Label
            display="flex"
            justifyContent="space-between"
            alignItems="flex-start"
            gap="2"
          >
            <Span>{label}</Span>
            {corner}
          </Stat.Label>
          {/* The figure is a part of the tile's own, so it can keep to its
              line, written as Stat writes a `value`. Its width comes from
              the tile, never from its text, so a long figure can't widen a
              grid's cell, and the text sits in a span the fit measures. */}
          <Stat.Value
            ref={figureRef}
            style={{ whiteSpace: 'nowrap', contain: 'inline-size' }}
          >
            {loading ? (
              <Skeleton />
            ) : (
              <span ref={textRef} style={{ display: 'inline-block' }}>
                {typeof value === 'number' ? (
                  <NumberFormatter
                    value={value}
                    format={format}
                    locale={locale}
                  />
                ) : (
                  value
                )}
              </span>
            )}
          </Stat.Value>
        </Stat>
        {children && (
          <Box p="0" mt="3" mb="0" hasShadow={false} bgColor="inherit">
            {children}
          </Box>
        )}
      </Flex>
    </Box>
  );
}
