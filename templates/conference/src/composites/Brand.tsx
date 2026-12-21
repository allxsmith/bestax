import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import { EVENT } from '../content';

/** The pier on a primary tile, the name, and the year on a soft Tag. */
export function Brand() {
  return (
    <Span display="inline-flex" alignItems="center" gap="2">
      <Icon
        name="bridge-water"
        radius="normal"
        bgColor="primary"
        textColor="white"
        size="medium"
      />
      <Span textSize="5" textWeight="bold">
        {EVENT.name}
      </Span>
      <Tag backgroundColor="primary" backgroundColorShade="soft">
        <Span textColor="primary" colorShade="on-scheme" textWeight="semibold">
          {EVENT.year}
        </Span>
      </Tag>
    </Span>
  );
}
