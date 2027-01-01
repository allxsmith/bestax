/** A van's number, on the yellow plate it carries on its back doors. */
export const Plate = ({ id, isLarge }: { id: string; isLarge?: boolean }) => (
  <span className={isLarge ? 'plate is-large' : 'plate'}>{id}</span>
);
