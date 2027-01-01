import { Image, Lightbox } from '@allxsmith/bestax-bulma';
import { RECEIPT_PHOTO } from '../chat/files';

/**
 * A photo the person attached, small in their message and full size in a
 * Lightbox. The demo's one photo is a drawing made for the template, a
 * receipt on a table, with no shop's name on it.
 */
export function ReceiptPhoto({ name }: { name: string }) {
  const alt = 'A paper receipt lying on a wooden table';
  return (
    <Lightbox
      items={[{ src: RECEIPT_PHOTO, alt, caption: name }]}
      ariaLabel={name}
    >
      {/* As wide as the photo, where a trigger fills the bubble it's in. */}
      <Lightbox.Trigger
        index={0}
        aria-label={`Open ${name} full size`}
        style={{ width: 'fit-content' }}
      >
        <Image
          as="div"
          src={RECEIPT_PHOTO}
          alt={alt}
          size="4by3"
          radius="normal"
          overflow="hidden"
          style={{ width: '9rem' }}
        />
      </Lightbox.Trigger>
    </Lightbox>
  );
}
