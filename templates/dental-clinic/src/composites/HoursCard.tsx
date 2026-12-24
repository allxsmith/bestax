import {
  Card,
  IconText,
  Span,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { HOURS } from '../content';
import { clockTime } from '../schedule';

// Monday first, as people read a week of opening hours.
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** The week's opening hours, today's row picked out. */
export function HoursCard() {
  const today = new Date().getDay();
  return (
    <Card fullHeight>
      <Card.Content>
        <Title as="h3" textSize="5" textWeight="semibold">
          <IconText
            iconProps={{
              name: 'clock',
              textColor: 'primary',
              colorShade: 'on-scheme',
            }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            Opening hours
          </IconText>
        </Title>
        <Table isFullwidth>
          <Table.Tbody>
            {WEEK.map(index => {
              const [day, open, close] = HOURS[index];
              const isToday = index === today;
              return (
                <Table.Tr key={day} isSelected={isToday}>
                  {/* Today's tag under the day's name, so it doesn't widen
                      the day's column and squeeze the times. */}
                  <Table.Th scope="row" textWeight="normal">
                    <Span display="block">{day}</Span>{' '}
                    {isToday && (
                      <Tag isRounded color="white">
                        Today
                      </Tag>
                    )}
                  </Table.Th>
                  {/* No left padding: the day's cell pads the gap between
                      the two, and the times keep the width. */}
                  <Table.Td textAlign="right" pl="0">
                    {open && close
                      ? `${clockTime(open)} to ${clockTime(close)}`
                      : 'Closed'}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Card.Content>
    </Card>
  );
}
