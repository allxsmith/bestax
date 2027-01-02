import type { ReactNode } from 'react';

/** A number worth reading from across the room, with its unit small. */
export const Reading = ({
  children,
  unit,
}: {
  children: ReactNode;
  unit?: string;
}) => (
  <p className="reading">
    {children}
    {unit && <span> {unit}</span>}
  </p>
);
