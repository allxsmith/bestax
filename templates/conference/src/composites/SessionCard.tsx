import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Box,
  Flex,
  Icon,
  IconText,
  Link,
  Span,
} from '@allxsmith/bestax-bulma';
import { roomLabel, type Talk } from '../content';
import { useSaved } from '../saved';
import { SaveButton } from './SaveButton';
import { TrackTag } from './ToneTag';

/**
 * A session in the timetable: its track and a bookmark, its title as the
 * link to its page, then who gives it and how long it runs. `room` adds
 * where it is, for the list a phone shows.
 */
export function SessionCard({ talk, room }: { talk: Talk; room?: boolean }) {
  const saved = useSaved().includes(talk.id);
  return (
    <Box
      className={`glasspier-session${saved ? ' is-saved' : ''}`}
      shadow="shadowless"
      p="3"
      mb="0"
      fullHeight
      display="flex"
      flexDirection="column"
    >
      <Flex justifyContent="space-between" alignItems="flex-start" gap="2">
        <TrackTag track={talk.track} />
        <SaveButton talk={talk.id} title={talk.title} />
      </Flex>
      <Link
        as={RouterLink}
        to={`/schedule/${talk.id}`}
        textColor="inherit"
        textWeight="semibold"
        display="block"
        mt="2"
      >
        {talk.title}
      </Link>
      <Flex
        flexWrap="wrap"
        alignItems="center"
        columnGap="3"
        rowGap="1"
        mt="auto"
        pt="3"
        textSize="7"
      >
        {talk.who && (
          <Span display="inline-flex" alignItems="center" gap="2">
            <Avatar name={talk.who} size={24} />
            <span>{talk.who}</span>
          </Span>
        )}
        {room && (
          <IconText textColor="grey">
            <Icon name="location-dot" size="small" />
            <span>{roomLabel(talk.room)}</span>
          </IconText>
        )}
        <Span textColor="grey">{talk.mins} min</Span>
        {talk.note && (
          <IconText textColor="grey">
            <Icon name="laptop" size="small" />
            <span>{talk.note}</span>
          </IconText>
        )}
      </Flex>
    </Box>
  );
}
