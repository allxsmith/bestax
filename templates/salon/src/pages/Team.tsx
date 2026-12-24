import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Flex,
  Paragraph,
  Span,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, Face, PageHead } from '../composites/Parts';
import { daysIn } from '../composites/daysIn';
import { relativeDay, time } from '../data/dates';
import { PEOPLE, SERVICES } from '../data/salon';
import { firstOpen, useSalon } from '../data/store';

/** Everyone who works here, with what they do and when they're next free. */
export function Team() {
  const salon = useSalon();
  return (
    <Band muted>
      <PageHead
        title="The team"
        lead="Five of us, over a bookshop. Pick whoever sounds like your kind of quiet."
      />
      {PEOPLE.map(person => {
        const theirs = SERVICES.filter(service =>
          service.by.includes(person.id)
        );
        const quickest = theirs.reduce((a, b) => (b.slots < a.slots ? b : a));
        const first = firstOpen(salon, [person], quickest.slots);
        return (
          <Box key={person.id}>
            <Flex gap="5" alignItems="flex-start" flexWrap="wrap">
              <Face person={person} size="96x96" />
              <Block
                flexGrow="1"
                mb="0"
                style={{ flexBasis: '18rem', flexShrink: 1 }}
              >
                <Title as="h2" textSize="4" mb="1">
                  <RouterLink to={`/team/${person.id}`}>
                    {person.name}
                  </RouterLink>
                </Title>
                <Paragraph mb="3">
                  {person.role}, {daysIn(salon, person.id)}
                </Paragraph>
                <Paragraph mb="3">{person.hello}</Paragraph>
                <Tags mb="0">
                  {person.known.map(each => (
                    <Tag key={each} isRounded>
                      {each}
                    </Tag>
                  ))}
                </Tags>
              </Block>
              <Block mb="0" flexShrink="0" style={{ width: '13rem' }}>
                <Button
                  as={RouterLink}
                  to={`/team/${person.id}?service=${quickest.id}`}
                  color="primary"
                  aria-label={`See ${person.first}'s times`}
                >
                  See times
                </Button>
                <Span display="block" textSize="7" mt="2">
                  {first
                    ? `${quickest.name}, first open ${relativeDay(first.day)}, ${time(first.at)}`
                    : 'Fully booked'}
                </Span>
              </Block>
            </Flex>
          </Box>
        );
      })}
    </Band>
  );
}
