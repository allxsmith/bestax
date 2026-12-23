import type { ReactNode } from 'react';
import {
  Block,
  Card,
  Flex,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { TYPES } from '../content';
import type { TypeKey } from '../types';
import { Intensity } from './Intensity';

/** A kind of class in a Card: its icon, how hard it is, its name and a line. */
export function TypeCard({
  type,
  headingLevel = 'h3',
  children,
}: {
  type: TypeKey;
  headingLevel?: 'h2' | 'h3';
  children: ReactNode;
}) {
  const { icon, color, name, line, intensity } = TYPES[type];
  return (
    <Card fullHeight display="flex" flexDirection="column">
      <Card.Content flexGrow="1" display="flex" flexDirection="column">
        <Flex justifyContent="space-between" alignItems="flex-start" gap="1.5">
          <Icon
            name={icon}
            size="large"
            textSize="4"
            radius="large"
            bgColor={color}
            backgroundColorShade="soft"
            textColor={color}
            colorShade="on-scheme"
          />
          <Intensity level={intensity} />
        </Flex>
        <Title
          as={headingLevel}
          textSize="4"
          textWeight="semibold"
          mt="4"
          mb="2"
        >
          {name}
        </Title>
        <Paragraph mb="4">{line}</Paragraph>
        <Block flexGrow="1" display="flex" flexDirection="column" mb="0">
          {children}
        </Block>
      </Card.Content>
    </Card>
  );
}
