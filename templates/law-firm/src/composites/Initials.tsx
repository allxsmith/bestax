import { Avatar } from '@allxsmith/bestax-bulma';

/** The look of every attorney's initials, as the team grid takes it. */
export const INITIALS = {
  color: 'primary',
  shade: '15',
  textColor: 'warning',
  textShade: 'base',
  shape: 'square',
} as const;

/**
 * Initials in gold on the firm's navy, as the team grid draws them. The name
 * always sits beside them, so they add nothing for a screen reader.
 */
export function Initials({
  name,
  initials,
  size,
}: {
  name: string;
  initials?: string;
  size: number;
}) {
  return (
    <Avatar
      alt=""
      name={name}
      initials={initials}
      size={size}
      shape="rounded"
      color="primary"
      backgroundColor="primary"
      backgroundColorShade="15"
      className="has-text-warning"
    />
  );
}
