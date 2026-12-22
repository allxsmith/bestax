import {
  Column,
  Columns,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Detail } from '../types';

/** The small features: an icon on a blue tile, a name and a line, four across. */
export function Details({ items }: { items: Detail[] }) {
  return (
    <Columns isMultiline>
      {items.map(({ icon, title, text }) => (
        <Column key={title} sizeTablet="half" sizeDesktop="one-quarter">
          <Icon
            name={icon}
            size="large"
            textSize="5"
            radius="large"
            bgColor="info"
            backgroundColorShade="soft"
            textColor="info"
            colorShade="on-scheme"
          />
          <Title as="h3" textSize="5" textWeight="semibold" mt="3" mb="2">
            {title}
          </Title>
          <Paragraph>{text}</Paragraph>
        </Column>
      ))}
    </Columns>
  );
}
