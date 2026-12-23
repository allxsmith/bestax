import {
  Button,
  Figure,
  Flex,
  Lightbox,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { useDrawnViewer } from '../blocks/media-gallery';
import { yearOf, type Photo } from '../content';
import { PhotoArt, PhotoBox } from './PhotoArt';

/**
 * Photographs packed into columns, each at its own shape. Press one and it
 * opens large, with where and how it was made, and the arrows go through the
 * rest of the wall.
 */
export function PhotoWall({
  photos,
  label,
  hasCaptions = true,
  isWide,
}: {
  photos: Photo[];
  /** What the viewer is called. */
  label: string;
  hasCaptions?: boolean;
  /** Three across on a desktop, rather than two. */
  isWide?: boolean;
}) {
  const { openAt, viewer } = useDrawnViewer(
    photos.map(photo => ({
      alt: photo.title,
      picture: <PhotoArt drawing={photo} label={photo.title} />,
      caption: `${photo.title}. ${photo.where}, ${photo.when}. ${photo.made}`,
    }))
  );
  return (
    <>
      <div className={isWide ? 'wall is-three' : 'wall'}>
        {photos.map((photo, index) => (
          <Figure key={photo.title} className="wall-photo" mx="0" mb="5">
            <Button
              className="photo-button"
              color="ghost"
              aria-label={`Open ${photo.title}`}
              onClick={event => {
                // Safari doesn't focus a button that's clicked, and the
                // viewer gives focus back to whatever had it.
                event.currentTarget.focus({ preventScroll: true });
                void openAt(index);
              }}
            >
              <PhotoBox drawing={photo} shape={photo.shape} isDecorative />
            </Button>
            {hasCaptions && (
              <Figure.Caption mt="2">
                <Flex
                  justifyContent="space-between"
                  alignItems="baseline"
                  flexWrap="wrap"
                  columnGap="3"
                  textSize="7"
                >
                  <Strong>{photo.title}</Strong>
                  <Span>
                    {photo.where}, {yearOf(photo)}
                  </Span>
                </Flex>
              </Figure.Caption>
            )}
          </Figure>
        ))}
      </div>
      <Lightbox {...viewer} ariaLabel={label} />
    </>
  );
}
