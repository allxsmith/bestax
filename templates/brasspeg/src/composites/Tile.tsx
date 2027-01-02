import { Avatar, Icon } from '@allxsmith/bestax-bulma';
import type { ItemSummary } from '../vault';

/** How many colors a tile's letter can have, in `index.css`. */
const HUES = 6;
const ICONS = {
  card: 'credit-card',
  note: 'file-lines',
  passkey: 'fingerprint',
} as const;

/** An item's letter on a color of its own, or what kind of thing it is. */
export function Tile({
  item,
  size = 40,
}: {
  item: ItemSummary;
  size?: number;
}) {
  if (item.kind !== 'login')
    return (
      <span
        className="tile"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <Icon name={ICONS[item.kind]} />
      </span>
    );
  const hue = (item.name.charCodeAt(0) * 7 + item.name.length) % HUES;
  return (
    <Avatar
      name={item.name}
      initials={item.name.charAt(0).toUpperCase()}
      size={size}
      shape="rounded"
      className={`letter is-hue-${hue}`}
      aria-hidden
    />
  );
}
