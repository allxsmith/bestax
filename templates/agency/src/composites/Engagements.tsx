import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Cell,
  Flex,
  Grid,
  Icon,
  IconText,
  ListItem,
  Paragraph,
  Tag,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PLANS } from '../content';

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/**
 * The three ways to hire the studio, side by side, with the one most
 * clients choose on primary's dark shade. They are fees for a project, in
 * the tens of thousands, where the pricing block's plans bill by the month
 * and write a price without grouping its digits.
 */
export function Engagements() {
  return (
    <Grid isFixed fixedCols={1} fixedColsDesktop={3} gap={3}>
      {PLANS.map(plan => {
        const on = Boolean(plan.popular);
        const strong = on ? 'white' : undefined;
        const weak = on
          ? ({ textColor: 'primary', colorShade: '90' } as const)
          : {};
        return (
          <Cell key={plan.name}>
            <Box
              fullHeight
              mb="0"
              p="5"
              display="flex"
              flexDirection="column"
              {...(on
                ? ({
                    bgColor: 'primary',
                    backgroundColorShade: '15',
                    textColor: 'white',
                  } as const)
                : {})}
            >
              <Flex justifyContent="space-between" alignItems="center">
                <Title as="h3" textSize="5" mb="0" textColor={strong}>
                  <Icon name={plan.icon} /> {plan.name}
                </Title>
                {on && (
                  <Tag isRounded color="primary">
                    Most chosen
                  </Tag>
                )}
              </Flex>
              <Paragraph mt="3" {...weak}>
                {plan.blurb}
              </Paragraph>
              <Title as="p" textSize="2" mt="5" mb="1" textColor={strong}>
                {dollars.format(plan.price)}
              </Title>
              <Paragraph textSize="7" {...weak}>
                {plan.unit}
              </Paragraph>
              <UnorderedList mt="5" flexGrow="1">
                {plan.features.map(feature => (
                  <ListItem key={feature} mb="2">
                    <IconText
                      iconProps={{
                        name: 'check',
                        textColor: 'primary',
                        colorShade: on ? '75' : 'on-scheme',
                      }}
                      {...weak}
                    >
                      {feature}
                    </IconText>
                  </ListItem>
                ))}
              </UnorderedList>
              <Button
                as={RouterLink}
                to="/contact"
                color={on ? 'white' : 'primary'}
                isRounded
                isFullwidth
                mt="5"
              >
                <span>Start with a {plan.name.toLowerCase()}</span>
                <Icon name="arrow-right" />
              </Button>
            </Box>
          </Cell>
        );
      })}
    </Grid>
  );
}
