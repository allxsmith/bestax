import {
  Box,
  Button,
  Card,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { TYPES } from '../content';
import { countOf, type Spot } from '../spots';
import { opensOn, shortDay, stateOf, type Session } from '../week';
import { SpotsTag } from './SpotsTag';
import { TypeTag } from './ToneTag';

interface SessionProps {
  session: Session;
  spot?: Spot;
  onOpen: (session: Session) => void;
}

/** What stands in for the spots once a class has started, or before it opens. */
function Closed({ session }: { session: Session }) {
  return (
    <Span textSize="7" textWeight="semibold">
      {stateOf(session) === 'past'
        ? 'Done'
        : `Opens ${shortDay(opensOn(session))}`}
    </Span>
  );
}

/**
 * A class in the week's grid: its length, its name, its coach and the room
 * left, on its type's soft shade. The whole tile is the button that opens
 * it. A class that has started, or that isn't open yet, is a plain tile.
 */
export function SessionTile({ session, spot, onOpen }: SessionProps) {
  const { name, coach, format } = session;
  const { color, icon } = TYPES[format.type];
  const open = stateOf(session) === 'open';
  const words = (
    <>
      <Span display="block" textSize="7">
        <Icon name={icon} size="small" /> {format.minutes} min
      </Span>
      <Strong display="block" textColor="inherit">
        {name}
      </Strong>
      <Span display="block" textSize="7">
        {coach.short}
      </Span>
    </>
  );
  if (!open)
    return (
      <Box
        shadow="shadowless"
        radius="normal"
        bgColor="scheme-main-bis"
        p="2"
        mb="0"
      >
        {words}
        <Closed session={session} />
      </Box>
    );
  return (
    <Button
      bgColor={color}
      backgroundColorShade="soft"
      textColor={color}
      colorShade="bold"
      isFullwidth
      className="yard-tile"
      aria-haspopup="dialog"
      onClick={() => onOpen(session)}
    >
      <span>
        {words}
        <Span display="block" mt="1">
          <SpotsTag session={session} spot={spot} />
        </Span>
      </span>
    </Button>
  );
}

/** A class in a phone's list, with its room and a button of its own. */
export function SessionRow({ session, spot, onOpen }: SessionProps) {
  const { name, coach, format, room, time } = session;
  const open = stateOf(session) === 'open';
  const full = countOf(session, spot).left === 0;
  return (
    <Card>
      <Card.Content p="4">
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="1"
        >
          <TypeTag type={format.type} />
          {open ? (
            <SpotsTag session={session} spot={spot} />
          ) : (
            <Closed session={session} />
          )}
        </Flex>
        <Title as="h4" textSize="5" textWeight="semibold" mt="3" mb="1">
          {name}
        </Title>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="1"
        >
          <Paragraph textSize="7">
            {coach.short} · {format.minutes} min · {room}
          </Paragraph>
          {open && (
            <Button
              size="small"
              color={full || spot ? undefined : 'primary'}
              isOutlined={!full && !spot}
              aria-haspopup="dialog"
              aria-label={`${spot ? 'See' : full ? 'Join the waitlist for' : 'Book'} ${name}, ${formatTime(time)}`}
              onClick={() => onOpen(session)}
            >
              {spot ? 'See it' : full ? 'Waitlist' : 'Book'}
            </Button>
          )}
        </Flex>
      </Card.Content>
    </Card>
  );
}
