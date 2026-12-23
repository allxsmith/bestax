import { useEffect, useState } from 'react';
import { Block, Button, Icon, Lightbox } from '@allxsmith/bestax-bulma';
import type { Home } from '../data/homes';
import { PhotoArt, photosOf, usePalette } from './Art';

/**
 * A listing's pictures and the Lightbox that shows each one large. The
 * Lightbox takes image addresses, and these pictures are drawings in the
 * page, so opening it writes each drawing out as an SVG file in the browser's
 * memory, let go once the next set or another page takes its place. A site
 * with photos passes their addresses and drops that step.
 */
export function Gallery({ home }: { home: Home }) {
  const palette = usePalette();
  const photos = photosOf(home);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ src: string; alt: string }[]>([]);
  useEffect(
    () => () => items.forEach(item => URL.revokeObjectURL(item.src)),
    [items]
  );
  const show = async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    setItems(
      photos.map(photo => ({
        src: URL.createObjectURL(
          new Blob(
            [
              renderToStaticMarkup(
                <PhotoArt home={home} photo={photo} palette={palette} />
              ),
            ],
            { type: 'image/svg+xml' }
          )
        ),
        alt: `${photo.name} of ${home.street}`,
        caption: photo.name,
      }))
    );
    setOpen(true);
  };
  return (
    <Lightbox
      items={items}
      open={open}
      onOpenChange={setOpen}
      ariaLabel={`Pictures of ${home.street}`}
    >
      <Block relative mb="0">
        <Block className="gallery" radius="large" overflow="clipped" mb="0">
          {photos.slice(0, 5).map(photo => (
            <div key={photo.name} className="gallery-photo">
              <PhotoArt
                home={home}
                photo={photo}
                palette={palette}
                fit="cover"
                label={`${photo.name} of ${home.street}`}
              />
            </div>
          ))}
        </Block>
        <Block
          overlay
          mb="0"
          p="3"
          display="flex"
          alignItems="flex-end"
          justifyContent="flex-end"
        >
          <Button onClick={() => void show()}>
            <Icon name="images" />
            <span>See all {photos.length} pictures</span>
          </Button>
        </Block>
      </Block>
    </Lightbox>
  );
}
