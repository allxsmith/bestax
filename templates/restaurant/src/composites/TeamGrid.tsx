import {
  Avatar,
  Card,
  Cell,
  Grid,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { SoftTag } from '../blocks/marketing-kit';
import { TEAM } from '../content';

/** The team, three across: each one's initials, name, role and a line. */
export function TeamGrid() {
  return (
    <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
      {TEAM.map(person => (
        <Cell key={person.name}>
          <Card fullHeight>
            <Card.Content textAlign="centered">
              <Avatar
                name={person.name}
                size="96x96"
                color="primary"
                mx="auto"
              />
              <Title as="h3" textSize="4" textWeight="semibold" mt="4" mb="2">
                {person.name}
              </Title>
              <SoftTag isRounded>{person.role}</SoftTag>
              <Paragraph mt="4">{person.text}</Paragraph>
            </Card.Content>
          </Card>
        </Cell>
      ))}
    </Grid>
  );
}
