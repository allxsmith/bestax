import { Icon } from '@allxsmith/bestax-bulma';

/** The ones Font Awesome draws in outline for free. */
const OUTLINED = ['calendar-days', 'file-lines', 'heart', 'truck'];

/** An icon the data names, in outline where there is one. */
export function Sign({
  name,
  size,
}: {
  name: string;
  size?: 'medium' | 'large';
}) {
  return (
    <Icon
      name={name}
      variant={OUTLINED.includes(name) ? 'regular' : 'solid'}
      size={size}
      className={size && `is-${size}-sign`}
    />
  );
}
