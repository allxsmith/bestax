import type { ReactNode } from 'react';
import { Icon } from '@allxsmith/bestax-bulma';

/** A list of things, ruled between. */
export const Rows = ({
  children,
  label,
}: {
  children: ReactNode;
  label?: string;
}) => (
  <ul className="rows" role="list" aria-label={label}>
    {children}
  </ul>
);

/** One thing in a list: an icon, its name, a note, and its control at the end. */
export function Row({
  icon,
  name,
  note,
  isTiled,
  isWarning,
  children,
}: {
  icon?: string;
  name: ReactNode;
  note?: ReactNode;
  /** Sets the icon in a small square. */
  isTiled?: boolean;
  isWarning?: boolean;
  children?: ReactNode;
}) {
  return (
    <li className="row">
      {icon && (
        <Icon
          name={icon}
          className={`${isTiled ? 'tile-icon' : 'row-icon'}${isWarning ? ' is-amiss' : ''}`}
        />
      )}
      <span className="row-words">
        <strong>{name}</strong>
        {note && <span className="quiet">{note}</span>}
      </span>
      {children}
    </li>
  );
}
