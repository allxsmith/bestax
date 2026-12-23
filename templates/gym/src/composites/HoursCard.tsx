import {
  Card,
  Flex,
  Icon,
  Paragraph,
  Span,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { HOURS } from '../content';
import { useNow } from '../useNow';
import { hoursOn, isOpen } from '../week';
import { ToneTag } from './ToneTag';

/** The week's hours, today's line picked out, and whether the doors are open now. */
export function HoursCard() {
  const now = useNow();
  const today = hoursOn(now);
  return (
    <Card mb="5">
      <Card.Content>
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="1.5"
          mb="4"
        >
          <Title as="h2" textSize="5" textWeight="semibold" mb="0">
            Opening hours
          </Title>
          {isOpen(now) ? (
            <ToneTag tone="success" icon="door-open" isRounded>
              Open now
            </ToneTag>
          ) : (
            <Tag isRounded>
              <Icon name="door-closed" size="small" />
              <span>Closed now</span>
            </Tag>
          )}
        </Flex>
        <Table isFullwidth>
          <Table.Tbody>
            {HOURS.map(hours => {
              const pick =
                hours === today
                  ? ({
                      backgroundColor: 'primary',
                      backgroundColorShade: 'soft',
                    } as const)
                  : {};
              return (
                <Table.Tr key={hours.label}>
                  <Table.Th scope="row" {...pick}>
                    {hours.label}
                  </Table.Th>
                  <Table.Td {...pick}>
                    {formatTime(hours.open)} to {formatTime(hours.close)}
                    <Span display="block" textSize="7">
                      {hours.note}
                    </Span>
                  </Table.Td>
                </Table.Tr>
              );
            })}
            <Table.Tr>
              <Table.Th scope="row">Holidays</Table.Th>
              <Table.Td>Closed on December 25 and January 1</Table.Td>
            </Table.Tr>
          </Table.Tbody>
        </Table>
        <Paragraph>
          <Icon name="key" size="small" /> Unlimited and Coached members get a
          key fob for the 24/7 floor.
        </Paragraph>
      </Card.Content>
    </Card>
  );
}
