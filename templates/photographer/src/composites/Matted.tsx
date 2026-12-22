import { Block } from '@allxsmith/bestax-bulma';
import type { Photo } from '../content';
import { PhotoBox } from './PhotoArt';

/** A print as it would hang: the photograph on a white mat, against a wall. */
export function Matted({
  photo,
  isLarge,
}: {
  photo: Photo;
  isLarge?: boolean;
}) {
  return (
    <Block
      bgColor="scheme-main-ter"
      radius="normal"
      p={isLarge ? '6' : '5'}
      mb="0"
    >
      <Block className="mat" p={isLarge ? '5' : '3'} mb="0">
        <PhotoBox
          drawing={photo}
          label={photo.title}
          shape="landscape"
          isSharp
        />
      </Block>
    </Block>
  );
}
