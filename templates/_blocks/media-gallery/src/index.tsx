/**
 * A gallery of pictures: the one on show in a Carousel, thumbnails that
 * pick it, and a Lightbox that opens it full screen. A picture is whatever
 * the page draws, a scene or an Image, so a product drawn in the color a
 * visitor picked shows here in that color, in the viewer too.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './media-gallery.css';
import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  Block,
  Button,
  Carousel,
  CarouselItem,
  IconButton,
  Lightbox,
  Span,
  Tag,
} from '@allxsmith/bestax-bulma';
import type { MediaItem } from './types';
import { useDrawnViewer } from './useDrawnViewer';

export { pictureUrl } from './pictureUrl';
export type { MediaItem } from './types';
export { useDrawnViewer } from './useDrawnViewer';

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
   * How many thumbnails a row `below` the picture holds. Left out, it's
   * from four to six, and more pictures than that take another row.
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

  const { openAt, viewer } = useDrawnViewer(items, {
    value: index,
    onChange: show,
  });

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
              void openAt(index);
            }}
          />
        ) : null}
      </Block>
      {thumbs === 'below' && strip}
      <Lightbox {...viewer} ariaLabel={ariaLabel} />
    </Block>
  );
}
