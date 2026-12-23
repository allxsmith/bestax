import type { ReactNode } from 'react';
import {
  Box,
  Flex,
  Icon,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Tone } from '../types';

/** A color's soft shade with text that reads on it, in light and dark. */
export const softly = (tone: Tone) =>
  ({
    bgColor: tone,
    backgroundColorShade: 'soft',
    textColor: tone,
    colorShade: 'on-scheme',
  }) as const;

/** A screen's head: its name, a line, and whatever sits at the far end. */
export function ScreenHead({
  title,
  text,
  end,
}: {
  title: string;
  text?: string;
  end?: ReactNode;
}) {
  return (
    <Flex justifyContent="space-between" alignItems="center" px="4" mb="3">
      <div>
        <Title as="p" textSize="4" textWeight="bold" mb="0">
          {title}
        </Title>
        {text && (
          <Paragraph textSize="7" textColor="grey">
            {text}
          </Paragraph>
        )}
      </div>
      {end}
    </Flex>
  );
}

/** A small heading over a list in the app. */
export const Label = ({ children }: { children: string }) => (
  <Paragraph
    textSize="7"
    textWeight="semibold"
    textColor="grey"
    textTransform="uppercase"
    px="4"
    mt="3"
    mb="1"
  >
    {children}
  </Paragraph>
);

/** A plant's round picture: an icon on its own color. */
export function PlantDot({
  icon,
  tone,
  isLarge,
}: {
  icon: string;
  tone: Tone;
  isLarge?: boolean;
}) {
  return (
    <Icon
      name={icon}
      size={isLarge ? 'large' : 'medium'}
      textSize={isLarge ? '4' : '6'}
      radius="rounded"
      flexShrink="0"
      {...softly(tone)}
    />
  );
}

/** A small tag, on a color's soft shade or on the scheme's grey. */
export function Pill({
  tone,
  icon,
  children,
}: {
  tone?: Tone;
  icon?: string;
  children: string;
}) {
  const words = tone && {
    textColor: tone,
    colorShade: 'on-scheme' as const,
  };
  return (
    <Tag
      backgroundColor={tone}
      backgroundColorShade={tone && 'soft'}
      px="2"
      className="rain-pill"
    >
      {icon && <Icon name={icon} size="small" {...words} />}
      <Span {...words}>{children}</Span>
    </Tag>
  );
}

/** A tinted note in the app, with an icon. */
export function Note({
  tone,
  icon,
  children,
}: {
  tone: Tone;
  icon: string;
  children: ReactNode;
}) {
  return (
    <Box
      shadow="shadowless"
      bgColor={tone}
      backgroundColorShade="soft"
      mx="4"
      mb="2"
      p="2"
      display="flex"
      gap="1"
      textSize="7"
    >
      <Icon name={icon} size="small" textColor={tone} colorShade="on-scheme" />
      <Span className="rain-tinted">{children}</Span>
    </Box>
  );
}

const TABS = [
  { name: 'Today', icon: 'sun' },
  { name: 'Plants', icon: 'seedling' },
  { name: 'Light', icon: 'lightbulb' },
  { name: 'Calendar', icon: 'calendar' },
];

/** The app's bar of tabs, at the foot of a screen. */
export function TabBar({ active }: { active: string }) {
  return (
    <Flex
      justifyContent="space-around"
      mt="auto"
      pt="2"
      pb="5"
      className="rain-tabbar"
    >
      {TABS.map(({ name, icon }) => {
        const color =
          name === active
            ? ({ textColor: 'primary', colorShade: 'on-scheme' } as const)
            : ({ textColor: 'grey' } as const);
        return (
          <Flex key={name} flexDirection="column" alignItems="center">
            <Icon name={icon} size="small" {...color} />
            <Span textSize="7" {...color}>
              {name}
            </Span>
          </Flex>
        );
      })}
    </Flex>
  );
}
