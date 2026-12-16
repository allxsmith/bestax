import {
  Box,
  Card,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Span,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { IconTile } from '../blocks/marketing-kit';
import { HOURS } from '../content';
import { hoursOn, isClosed } from '../schedule';

/** Monday first, as the week reads on a menu. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** The week's hours in a Table, today picked out, with the holiday closure under it. */
export function HoursCard() {
  const today = new Date();
  const hours = hoursOn(today);
  const now = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;
  const open = Boolean(hours && now < hours.close);
  const tag = open
    ? 'Open tonight'
    : hours
      ? 'Closed for tonight'
      : 'Closed today';
  return (
    <Card fullHeight>
      <Card.Content>
        <Flex alignItems="center" gap="3" flexWrap="wrap">
          <IconTile name="clock" />
          <div>
            <Title as="h3" textSize="4" textWeight="semibold" mb="0">
              Opening hours
            </Title>
            <Paragraph textColor="grey">
              Kitchen closes 30 minutes before
            </Paragraph>
          </div>
          <Tag
            isRounded
            ml="auto"
            backgroundColor={open ? 'success' : undefined}
            backgroundColorShade={open ? 'soft' : undefined}
          >
            <Icon
              name={open ? 'circle-check' : 'moon'}
              size="small"
              textColor={open ? 'success' : undefined}
              colorShade={open ? 'on-scheme' : undefined}
            />
            <Span
              textColor={open ? 'success' : undefined}
              colorShade={open ? 'on-scheme' : undefined}
            >
              {tag}
            </Span>
          </Tag>
        </Flex>
        <Table isFullwidth mt="4">
          <Table.Tbody>
            {WEEK.map(i => {
              const [day, from, to, brunch] = HOURS[i];
              const isToday = i === today.getDay();
              // A holiday shuts a day its hours keep open.
              const shut = isToday && isClosed(today);
              const pick = isToday
                ? ({
                    bgColor: 'primary',
                    backgroundColorShade: 'soft',
                  } as const)
                : {};
              const strong = isToday
                ? ({
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                    textWeight: 'semibold',
                  } as const)
                : {};
              return (
                <Table.Tr key={day}>
                  <Table.Th scope="row" textWeight="normal" {...pick}>
                    <Span {...strong}>{day}</Span>
                    {isToday && (
                      <Span textSize="7" ml="2" {...strong}>
                        Today
                      </Span>
                    )}
                  </Table.Th>
                  <Table.Td textAlign="right" {...pick}>
                    <Span
                      {...strong}
                      textColor={from && !shut ? strong.textColor : 'grey'}
                    >
                      {from && to && !shut
                        ? `${formatTime(from)} to ${formatTime(to)}`
                        : 'Closed'}
                    </Span>
                    {brunch && !shut && (
                      <Span display="block" textSize="7" textColor="grey">
                        Brunch {brunch}
                      </Span>
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
        <Box shadow="shadowless" bgColor="scheme-main-ter" p="3" mb="0">
          <IconText>
            <Icon name="snowflake" textColor="primary" colorShade="on-scheme" />
            <span>Closed December 24 to 26 for the holidays.</span>
          </IconText>
        </Box>
      </Card.Content>
    </Card>
  );
}
