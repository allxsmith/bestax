import {
  Card,
  Icon,
  IconText,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { HOURS } from '../content';

// Monday first, as people read a week of opening hours.
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** The week's opening hours, today's row picked out. */
export function HoursCard() {
  const today = new Date().getDay();
  return (
    <Card fullHeight>
      <Card.Content>
        <Title as="h3" textSize="5" textWeight="semibold">
          <IconText>
            <Icon name="clock" textColor="primary" colorShade="on-scheme" />
            <span>Opening hours</span>
          </IconText>
        </Title>
        <Table isFullwidth>
          <Table.Tbody>
            {WEEK.map(index => {
              const [day, open, close] = HOURS[index];
              const isToday = index === today;
              return (
                <Table.Tr key={day} isSelected={isToday}>
                  <Table.Th scope="row" textWeight="normal">
                    {day}{' '}
                    {isToday && (
                      <Tag isRounded color="white" ml="1">
                        Today
                      </Tag>
                    )}
                  </Table.Th>
                  <Table.Td textAlign="right">
                    {open && close
                      ? `${formatTime(open)} to ${formatTime(close)}`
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
