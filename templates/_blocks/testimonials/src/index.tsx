/**
 * Quotes from customers, three across from a tablet up: five stars, the
 * quote, and who said it, with their initials in an Avatar.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  Avatar,
  Block,
  Card,
  Cell,
  Grid,
  Icon,
  Level,
  Media,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';

export interface Quote {
  quote: string;
  name: string;
  /** Who they are: a role and a company, or how long they've been a patient. */
  role: string;
}

/** Five stars, a picture of a five-star rating. */
function FiveStars() {
  return (
    <Span role="img" aria-label="Rated 5 out of 5" textColor="warning">
      {[1, 2, 3, 4, 5].map(star => (
        <Icon key={star} name="star" />
      ))}
    </Span>
  );
}

export function Testimonials({ quotes }: { quotes: Quote[] }) {
  return (
    <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
      {quotes.map(({ quote, name, role }) => (
        <Cell key={name}>
          <Card fullHeight display="flex" flexDirection="column">
            <Card.Content flexGrow="1" display="flex" flexDirection="column">
              <Level isMobile mb="4">
                <Level.Left>
                  <FiveStars />
                </Level.Left>
                <Level.Right>
                  <Icon
                    name="quote-right"
                    size="large"
                    textSize="3"
                    textColor="primary"
                    colorShade="soft"
                  />
                </Level.Right>
              </Level>
              <Block flexGrow="1" mb="0">
                <blockquote>{quote}</blockquote>
              </Block>
              <Media display="flex" alignItems="center" mt="5">
                <Media.Left>
                  <Avatar name={name} size="48x48" color="primary" />
                </Media.Left>
                <Media.Content>
                  <Strong display="block">{name}</Strong>
                  <Span textColor="grey">{role}</Span>
                </Media.Content>
              </Media>
            </Card.Content>
          </Card>
        </Cell>
      ))}
    </Grid>
  );
}
