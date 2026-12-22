import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

/** Driftwire's mark and name, with a tag for the status site. */
export function Brand({ tag }: { tag?: string }) {
  return (
    <Span display="inline-flex" alignItems="center" gap="1">
      <Icon
        name="wave-square"
        radius="normal"
        bgColor="primary"
        textColor="primary"
        colorShade="invert"
      />
      <Span textWeight="bold" textSize="5">
        {SITE.name}
      </Span>
      {tag && <Tag size="normal">{tag}</Tag>}
    </Span>
  );
}
