import {
  Box,
  Button,
  Flex,
  Icon,
  ListItem,
  Paragraph,
  Span,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { DateTile } from '../blocks/event-list';
import { dayKey, useStudent } from '../course';
import { CLASS_KINDS, timeOf, type ClassEvent } from '../schedule';

/** The next things on, each opening its details. */
export function ComingUp({
  events,
  onPick,
}: {
  events: ClassEvent[];
  onPick: (event: ClassEvent) => void;
}) {
  const { seats } = useStudent();
  return (
    <Box>
      <Title as="h2" textSize="5" mb="4">
        Coming up
      </Title>
      {events.length === 0 && (
        <Paragraph>Nothing of that kind in the next ten weeks.</Paragraph>
      )}
      <UnorderedList>
        {events.map(event => (
          <ListItem key={event.id} mb="4">
            <Flex gap="3" alignItems="center">
              <DateTile date={dayKey(event.start)} color="primary" />
              <div className="noon-words">
                <Strong display="block">{event.title}</Strong>
                <Paragraph textSize="7" mb="1">
                  <Icon name={CLASS_KINDS[event.kind].icon} size="small" />{' '}
                  {timeOf(event)}
                  {seats.includes(event.id) && ', your seat is saved'}
                </Paragraph>
                <Button
                  size="small"
                  onClick={() => onPick(event)}
                  aria-label={`Details: ${event.title}, ${event.start.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`}
                >
                  <Span>Details</Span>
                </Button>
              </div>
            </Flex>
          </ListItem>
        ))}
      </UnorderedList>
    </Box>
  );
}
