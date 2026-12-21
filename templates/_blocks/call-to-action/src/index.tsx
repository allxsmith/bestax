/**
 * A call to action in a rounded band of its own: an eyebrow, a size 3
 * heading, a line, and the actions. `split` puts the actions beside the
 * words from the desktop up; `centered` stacks everything in the middle,
 * for a form such as an email sign-up. `art` sets a picture beside the
 * words in the split layout, with the actions under them, all centered
 * over the picture on a phone. The split layouts sit on a hero's body, whose
 * side padding is half as wide on a phone, so the actions have room there.
 */
import type { ReactNode } from 'react';
import {
  Box,
  Column,
  Columns,
  Flex,
  Group,
  Hero,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../marketing-kit';

export function CallToAction({
  eyebrow,
  icon,
  title,
  text,
  actions,
  note,
  layout = 'split',
  tone = 'primary',
  titleId,
  art,
}: {
  /** A Tag above the heading. */
  eyebrow?: ReactNode;
  /** An icon tile: above the heading when centered, and before the words when split. */
  icon?: string;
  title: ReactNode;
  text?: ReactNode;
  /** The buttons, or a form. */
  actions: ReactNode;
  /** A line under the actions, such as "No card needed". */
  note?: ReactNode;
  layout?: 'split' | 'centered';
  /** `primary`, or `deep` for primary's dark shade. */
  tone?: 'primary' | 'deep';
  titleId?: string;
  /**
   * A picture beside the words, such as a mascot, in the split layout. The
   * actions then sit in a row under the words, stacked full width on a
   * phone, where the picture sits above. With `art`, `icon` is left out.
   * The centered layout shows no art.
   */
  art?: ReactNode;
}) {
  const colors =
    tone === 'deep'
      ? ({ bgColor: 'primary', backgroundColorShade: '15' } as const)
      : ({ bgColor: 'primary' } as const);
  const words = (
    <>
      {eyebrow}
      <Title
        as="h2"
        id={titleId}
        textSize="3"
        textWeight="bold"
        textColor="white"
        mt="3"
      >
        {title}
      </Title>
      {text && (
        <SubTitle
          as="p"
          textSize="5"
          textColor="primary"
          colorShade="90"
          mt="3"
        >
          {text}
        </SubTitle>
      )}
    </>
  );
  if (layout === 'centered') {
    return (
      <Box shadow="shadowless" px="5" py="6" textAlign="centered" {...colors}>
        {icon && (
          <Flex justifyContent="center">
            <IconTile name={icon} tone="on-primary" />
          </Flex>
        )}
        {words}
        <Columns isCentered mt="4" mb="0">
          <Column sizeTablet="10" sizeDesktop="7">
            {actions}
          </Column>
        </Columns>
        {note}
      </Box>
    );
  }
  // Bulma's hero body pads 3rem a side from a tablet up and 1.5rem on a
  // phone, where 3rem leaves the actions too little of a narrow screen.
  const band = (content: ReactNode) => (
    <Hero as="div" radius="large" {...colors}>
      <Hero.Body>{content}</Hero.Body>
    </Hero>
  );
  if (art) {
    return band(
      <Columns isVCentered gap="6">
        <Column
          sizeMobile="half"
          offsetMobile="one-quarter"
          sizeTablet="3"
          sizeDesktop="2"
        >
          {art}
        </Column>
        <Column textAlignMobile="centered">
          {words}
          {/* Full width and stacked on a phone, in a row from a tablet up. */}
          <Group breakpoint="tablet" alignItems="stretch" mt="5">
            {actions}
          </Group>
          {note}
        </Column>
      </Columns>
    );
  }
  return band(
    <Columns isVCentered isDesktop>
      {icon && (
        <Column isNarrow>
          <IconTile name={icon} tone="on-primary" />
        </Column>
      )}
      <Column>{words}</Column>
      <Column isNarrow>
        <Flex flexDirection="column" gap="3">
          {actions}
        </Flex>
        {note}
      </Column>
    </Columns>
  );
}
