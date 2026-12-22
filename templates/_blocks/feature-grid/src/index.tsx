/**
 * A grid of cards, each a feature or a service: an icon on a soft tile, a
 * heading, a line or two, and an optional footer row such as a price and a
 * link. One column on a phone, two on a tablet and three from the desktop.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import type { ReactNode } from 'react';
import {
  Card,
  Cell,
  Flex,
  Grid,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../marketing-kit';

export interface Feature {
  /** A Font Awesome icon's name, `tooth` or `bolt`. */
  icon: string;
  title: string;
  text: ReactNode;
  /**
   * A row along the card's foot, such as a price beside a link. What doesn't
   * fit beside the rest wraps to a line under it. A `Flex` lays the row out
   * and spaces its pieces, so they need no margins of their own.
   */
  footer?: ReactNode;
  /** A tag at the card's top right, beside the icon, such as "New". */
  aside?: ReactNode;
}

export function FeatureGrid({
  features,
  headingLevel = 'h3',
}: {
  features: Feature[];
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <Grid
      isFixed
      fixedCols={1}
      fixedColsTablet={2}
      fixedColsDesktop={3}
      gap={5}
    >
      {features.map(feature => (
        <Cell key={feature.title}>
          <Card fullHeight display="flex" flexDirection="column">
            <Card.Content flexGrow="1">
              {feature.aside ? (
                <Flex
                  justifyContent="space-between"
                  alignItems="flex-start"
                  gap="3"
                >
                  <IconTile name={feature.icon} />
                  {feature.aside}
                </Flex>
              ) : (
                <IconTile name={feature.icon} />
              )}
              <Title
                as={headingLevel}
                textSize="5"
                textWeight="semibold"
                mt="4"
                mb="2"
              >
                {feature.title}
              </Title>
              <Paragraph>{feature.text}</Paragraph>
            </Card.Content>
            {feature.footer && (
              <Card.Content pt="0">
                {/* What no longer fits beside the rest wraps to a line under
                    it, rather than shrinking beside it, so a price that fits
                    the card on a line of its own stays whole. */}
                <Flex
                  justifyContent="space-between"
                  alignItems="center"
                  flexWrap="wrap"
                  gap="2"
                >
                  {feature.footer}
                </Flex>
              </Card.Content>
            )}
          </Card>
        </Cell>
      ))}
    </Grid>
  );
}
