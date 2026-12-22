import {
  Card,
  Cell,
  Grid,
  IconText,
  ListItem,
  Paragraph,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';
import { PAYMENT } from '../content';

/** Insurance, the membership plan and payment plans, side by side. */
export function PaymentOptions() {
  return (
    <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
      {PAYMENT.map(option => (
        <Cell key={option.title}>
          <Card fullHeight>
            <Card.Content>
              <IconTile name={option.icon} />
              <Title as="h3" textSize="5" textWeight="semibold" mt="4" mb="2">
                {option.title}
              </Title>
              <Paragraph>{option.text}</Paragraph>
              <UnorderedList mt="4">
                {option.points.map(point => (
                  <ListItem key={point} mb="2">
                    <IconText
                      iconProps={{
                        name: 'check',
                        textColor: 'primary',
                        colorShade: 'on-scheme',
                      }}
                      display="inline-flex"
                      flexWrap="nowrap"
                    >
                      {point}
                    </IconText>
                  </ListItem>
                ))}
              </UnorderedList>
            </Card.Content>
          </Card>
        </Cell>
      ))}
    </Grid>
  );
}
