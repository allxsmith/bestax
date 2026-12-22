import { Title, type TitleProps } from '@allxsmith/bestax-bulma';

/** A heading in the shop's display face, for a page's title and its sections'. */
export function DisplayTitle({ className, ...props }: TitleProps) {
  return (
    <Title
      textWeight="normal"
      {...props}
      className={['is-display', className].filter(Boolean).join(' ')}
    />
  );
}
