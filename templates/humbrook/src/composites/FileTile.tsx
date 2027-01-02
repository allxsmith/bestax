import { Icon } from '@allxsmith/bestax-bulma';
import { SentPicture } from './SentPicture';

/** What kind of file it is, or the picture itself, small. Its name is beside it. */
export function FileTile({
  icon,
  picture,
}: {
  icon: string;
  picture?: string;
}) {
  return (
    <span className="file-tile" aria-hidden="true">
      {picture ? (
        <SentPicture picture={picture} alt="" />
      ) : (
        <Icon name={icon} />
      )}
    </span>
  );
}
