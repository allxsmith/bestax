import type { ReactNode } from 'react';
import { Box, Flex, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import type { Tone } from './ToneTile';

/** A tinted note: an icon, a bold line and what to know. */
export function Note({
  icon,
  title,
  tone = 'primary',
  children,
}: {
  icon: string;
  title: string;
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <Box
      shadow="shadowless"
      bgColor={tone}
      backgroundColorShade="soft"
      mb="0"
      p="4"
    >
      <Flex gap="2">
        <Icon name={icon} textColor={tone} colorShade="bold" />
        <div>
          <Strong textColor={tone} colorShade="bold">
            {title}
          </Strong>
          <Paragraph textColor={tone} colorShade="bold">
            {children}
          </Paragraph>
        </div>
      </Flex>
    </Box>
  );
}
