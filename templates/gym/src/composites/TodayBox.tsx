import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Cell,
  Container,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { IconTile } from '../blocks/marketing-kit';
import { countOf, useSpots } from '../spots';
import { useNow } from '../useNow';
import { dayKey, upNext } from '../week';
import { SpotsTag } from './SpotsTag';
import { TypeTag } from './ToneTag';

/** The next classes on the timetable, in a Box over the hero's foot. */
export function TodayBox() {
  const spots = useSpots();
  const { day, word, sessions } = upNext(useNow());
  const title = day.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  return (
    <Section className="yard-lift" py="0">
      <Container>
        <Box p="5">
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="1.5"
            mb="5"
          >
            <Flex alignItems="center" gap="1.5">
              <IconTile name="calendar-day" />
              <div>
                <Title as="h2" textSize="5" textWeight="semibold" mb="0">
                  {word}, {title}
                </Title>
                <Paragraph>Up next on the timetable</Paragraph>
              </div>
            </Flex>
            <Link
              as={RouterLink}
              to={`/timetable?day=${dayKey(day)}`}
              textColor="primary"
              colorShade="on-scheme"
              textWeight="semibold"
            >
              <Span display="inline-flex" alignItems="center" gap="2">
                <span>Full timetable</span>
                <Icon name="arrow-right" size="small" />
              </Span>
            </Link>
          </Flex>
          <Grid
            isFixed
            fixedCols={1}
            fixedColsTablet={2}
            fixedColsDesktop={4}
            gap={4}
          >
            {sessions.slice(0, 4).map(session => {
              const spot = spots[session.id];
              const full = countOf(session, spot).left === 0;
              return (
                <Cell key={session.id}>
                  <Title as="h3" textSize="5" textWeight="semibold" mb="2">
                    {formatTime(session.time)}
                  </Title>
                  <TypeTag type={session.format.type} />
                  <Strong display="block" mt="2">
                    {session.name}
                  </Strong>
                  <Paragraph textSize="7">
                    {session.coach.short} · {session.format.minutes} min ·{' '}
                    {session.room}
                  </Paragraph>
                  <Flex alignItems="center" gap="1" mt="3">
                    <SpotsTag session={session} spot={spot} />
                    <Button
                      as={RouterLink}
                      to={`/timetable?class=${session.id}`}
                      size="small"
                      color={full || spot ? undefined : 'primary'}
                      isOutlined={!full && !spot}
                      ml="auto"
                      aria-label={`${spot ? 'See' : full ? 'Join the waitlist for' : 'Book'} ${session.name}, ${formatTime(session.time)}`}
                    >
                      {spot ? 'See it' : full ? 'Waitlist' : 'Book'}
                    </Button>
                  </Flex>
                </Cell>
              );
            })}
          </Grid>
        </Box>
      </Container>
    </Section>
  );
}
