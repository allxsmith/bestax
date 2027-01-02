import type { ReactNode } from 'react';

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

/** One thing in a list: its name, a note, and its control at the end. */
export const Row = ({
  name,
  note,
  children,
}: {
  name: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
}) => (
  <li className="row">
    <span className="row-words">
      <strong>{name}</strong>
      {note && <span className="quiet">{note}</span>}
    </span>
    {children}
  </li>
);
