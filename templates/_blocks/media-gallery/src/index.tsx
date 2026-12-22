/**
 * A gallery of pictures: the one on show in a Carousel, thumbnails that
 * pick it, and a Lightbox that opens it full screen. A picture is whatever
 * the page draws, a scene or an Image, so a product drawn in the color a
 * visitor picked shows here in that color, in the viewer too.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './media-gallery.css';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  Block,
  Button,
  Carousel,
  CarouselItem,
  IconButton,
  Lightbox,
  Span,
  Tag,
  type LightboxItem,
} from '@allxsmith/bestax-bulma';
import { pictureUrl } from './pictureUrl';

export { pictureUrl } from './pictureUrl';

export interface MediaItem {
  /**
   * What the picture shows. It names the picture's thumbnail, and the
   * viewer reads it out.
   */
  alt: string;
  /** The picture as the page draws it: a scene, or an Image. */
  picture: ReactNode;
  /** The thumbnail's own drawing, such as a closer crop. Left out, it's `picture`. */
  thumb?: ReactNode;
  /**
   * The address of the image the viewer shows. Left out, the viewer shows
   * `picture` itself, which then has to be one `<svg>` that carries its own
   * colors, as a scene is (`pictureUrl`).
   */
  src?: string;
  /** A line under the picture in the viewer. */
  caption?: ReactNode;
}

/** The words the gallery writes, for another language. */
export interface MediaGalleryLabels {
  /** The full-screen button's name. */
  zoom?: string;
  /** The name of the group of thumbnails. */
  pick?: string;
  /** The count over the picture, from the picture's place and how many there are. */
  count?: (current: number, total: number) => string;
}

const COUNT = (current: number, total: number) => `${current} / ${total}`;

export function MediaGallery({
  items,
  thumbs = 'below',
  columns = Math.min(Math.max(items.length, 4), 6),
  value,
  defaultValue = 0,
  onChange,
  badge,
  count = false,
  zoom = true,
  ariaLabel = 'Pictures',
  labels,
  className,
}: {
  items: MediaItem[];
  /**
   * Where the thumbnails go: a row `below` the picture at every width, or a
   * column at its `side` from a tablet up, which a phone trades for the
   * Carousel's dots.
   */
  thumbs?: 'below' | 'side';
  /**
   * How many thumbnails a row `below` the picture holds. Left out, one row
   * holds them all, from four to six across.
   */
  columns?: number;
  /** The index of the picture on show (controlled). */
  value?: number;
  /** The picture an uncontrolled gallery opens on. */
  defaultValue?: number;
  /** Called with the new index when a thumbnail, an arrow, a swipe or the viewer changes the picture. */
  onChange?: (value: number) => void;
  /** Over the picture's top corner, such as a "Bestseller" Tag. */
  badge?: ReactNode;
  /** Shows the picture's place over its bottom corner, such as "1 / 5". */
  count?: boolean;
  /** Offers the full-screen viewer. */
  zoom?: boolean;
  /** The gallery's name, which the Carousel and the viewer take too. */
  ariaLabel?: string;
  labels?: MediaGalleryLabels;
  className?: string;
}) {
  const [own, setOwn] = useState(defaultValue);
  const last = Math.max(items.length - 1, 0);
  const index = Math.min(Math.max(value ?? own, 0), last);
  const show = (next: number) => {
    setOwn(next);
    onChange?.(next);
  };

  // The viewer's images, drawn when it opens, so they show the pictures as
  // they are then. A drawn picture's file stays in memory until it's let go.
  const [viewer, setViewer] = useState<LightboxItem[]>([]);
  const [open, setOpen] = useState(false);
  const filesRef = useRef<string[]>([]);
  const drawingRef = useRef(false);
  const mountedRef = useRef(true);
  const release = useCallback(() => {
    filesRef.current.forEach(file => URL.revokeObjectURL(file));
    filesRef.current = [];
  }, []);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      release();
    };
  }, [release]);

  const openViewer = async () => {
    if (drawingRef.current) return;
    drawingRef.current = true;
    const drawn = await Promise.all(
      items.map(async ({ src, picture, alt, caption }) => {
        if (src !== undefined) return { src, alt, caption, made: false };
        // A picture that can't be drawn shows as an image that didn't
        // load, and the rest of the viewer still opens.
        const file = await pictureUrl(picture).catch(() => '');
        return { src: file, alt, caption, made: file !== '' };
      })
    );
    drawingRef.current = false;
    release();
    filesRef.current = drawn.filter(({ made }) => made).map(({ src }) => src);
    if (!mountedRef.current) return release();
    setViewer(drawn.map(({ src, alt, caption }) => ({ src, alt, caption })));
    setOpen(true);
  };

  // One picture has nothing to pick from, so it gets the whole width.
  const many = items.length > 1;
  const strip = many && (
    <Block
      mb="0"
      className="media-gallery-thumbs"
      role="group"
      aria-label={labels?.pick ?? 'Choose a picture'}
      style={{ '--media-gallery-columns': columns } as CSSProperties}
    >
      {items.map((item, at) => (
        <Button
          key={at}
          type="button"
          className="media-gallery-thumb"
          aria-label={item.alt}
          aria-current={at === index ? 'true' : undefined}
          onClick={() => show(at)}
        >
          {item.thumb ?? item.picture}
        </Button>
      ))}
    </Block>
  );

  return (
    <Block
      className={['media-gallery', `is-${many ? thumbs : 'below'}`, className]
        .filter(Boolean)
        .join(' ')}
    >
      {thumbs === 'side' && strip}
      <Block mb="0" className="media-gallery-stage">
        <Carousel
          value={index}
          onChange={show}
          ariaLabel={ariaLabel}
          indicator={many && thumbs === 'side'}
          indicatorInside
        >
          {items.map((item, at) => (
            <CarouselItem key={at}>{item.picture}</CarouselItem>
          ))}
        </Carousel>
        {badge ? <Span className="media-gallery-badge">{badge}</Span> : null}
        {count && many ? (
          <Tag isRounded className="media-gallery-count" aria-hidden="true">
            {(labels?.count ?? COUNT)(index + 1, items.length)}
          </Tag>
        ) : null}
        {zoom && items.length > 0 ? (
          <IconButton
            icon="expand"
            isRounded
            className="media-gallery-zoom"
            aria-label={labels?.zoom ?? 'Open full screen'}
            aria-haspopup="dialog"
            onClick={event => {
              // Safari leaves a clicked button without the focus, which the
              // viewer gives back to whatever had it.
              event.currentTarget.focus({ preventScroll: true });
              void openViewer();
            }}
          />
        ) : null}
      </Block>
      {thumbs === 'below' && strip}
      <Lightbox
        items={viewer}
        open={open}
        onOpenChange={setOpen}
        value={index}
        onChange={show}
        ariaLabel={ariaLabel}
      />
    </Block>
  );
}
