import type { ReactNode } from 'react';
import {
  Column,
  Columns,
  IconText,
  ListItem,
  Paragraph,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PhoneFrame } from '../blocks/device-frame';
import { IconTile } from '../blocks/marketing-kit';
import { SCREENS } from '../screens';
import type { Tool } from '../types';

/**
 * One of the app's four tools: what it does on one side, and its screen on a
 * phone, on a panel of its own color, on the other.
 */
export function ToolRow({
  tool,
  headingLevel = 'h2',
  isFlipped,
  children,
}: {
  tool: Tool;
  headingLevel?: 'h2' | 'h3';
  /** Puts the phone on the left, from the desktop up. */
  isFlipped?: boolean;
  /** Under the points, such as a link. */
  children?: ReactNode;
}) {
  const Screen = SCREENS[tool.key];
  return (
    <Columns
      isDesktop
      isVCentered
      gapDesktop="8"
      className={isFlipped ? 'rain-flipped' : undefined}
    >
      <Column>
        <IconTile name={tool.icon} />
        <Title as={headingLevel} textSize="3" textWeight="bold" mt="4" mb="3">
          {tool.title}
        </Title>
        <Paragraph textSize="5">{tool.text}</Paragraph>
        <UnorderedList mt="5">
          {tool.points.map(point => (
            <ListItem key={point} mb="2">
              <IconText
                display="inline-flex"
                flexWrap="nowrap"
                iconProps={{
                  name: 'circle-check',
                  textColor: 'primary',
                  colorShade: 'on-scheme',
                }}
              >
                {point}
              </IconText>
            </ListItem>
          ))}
        </UnorderedList>
        {children}
      </Column>
      <Column>
        <div className={`rain-panel is-${tool.tone}`}>
          <PhoneFrame label={tool.screen}>
            <Screen />
          </PhoneFrame>
        </div>
      </Column>
    </Columns>
  );
}
