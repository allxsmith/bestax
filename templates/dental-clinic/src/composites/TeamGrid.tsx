import { Link } from 'react-router';
import {
  Avatar,
  Button,
  Card,
  Cell,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { TEAM, providerValue } from '../content';

/** The dentists, each with their initials, their letters, what they do and a way to book them. */
export function TeamGrid() {
  return (
    <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
      {TEAM.map(dentist => (
        <Cell key={dentist.name}>
          <Card
            fullHeight
            display="flex"
            flexDirection="column"
            textAlign="centered"
          >
            <Card.Content
              flexGrow="1"
              display="flex"
              flexDirection="column"
              alignItems="center"
            >
              <Avatar
                name={dentist.name.replace('Dr. ', '')}
                size="96x96"
                color="primary"
              />
              <Title as="h3" textSize="5" textWeight="semibold" mt="4" mb="2">
                {dentist.name}
              </Title>
              {/* The letters on a line of their own, so each specialty
                  sits on the card's center line whatever their width. */}
              <Flex flexDirection="column" alignItems="center" gap="1">
                <Tag>{dentist.letters}</Tag>
                <Span
                  textWeight="semibold"
                  textColor="primary"
                  colorShade="on-scheme"
                >
                  {dentist.focus}
                </Span>
              </Flex>
              <Paragraph mt="3" flexGrow="1">
                {dentist.text}
              </Paragraph>
              <Button
                as={Link}
                to="/book"
                state={{ start: { provider: providerValue(dentist.name) } }}
                color="primary"
                isOutlined
                mt="5"
              >
                <Icon name="calendar-plus" />
                <span>
                  Book with{' '}
                  {dentist.name
                    .split(' ')
                    .slice(0, 1)
                    .concat(dentist.name.split(' ').slice(-1))
                    .join(' ')}
                </span>
              </Button>
            </Card.Content>
          </Card>
        </Cell>
      ))}
    </Grid>
  );
}
