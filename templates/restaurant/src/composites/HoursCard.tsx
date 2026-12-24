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

/**
 * A time range whose times each stay whole ("5:00 PM", never "5:00" over
 * "PM"), so a narrow row breaks it between the two times.
 */
const whole = (range: string) => range.replace(/(\d)\s?([AP]M)/g, '$1\u00a0$2');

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
  // Tonight's state, at the header's right from a tablet up and under the
  // note on a phone, so the clock keeps its place beside the title there,
  // as the Find us card's pin does.
  const status = (where: 'phone' | 'wide') => (
    <Tag
      isRounded
      ml={where === 'wide' ? 'auto' : undefined}
      alignSelf={where === 'wide' ? 'center' : undefined}
      mt={where === 'phone' ? '2' : undefined}
      displayMobile={where === 'wide' ? 'none' : undefined}
      displayTablet={where === 'phone' ? 'none' : undefined}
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
  );
  return (
    <Card fullHeight>
      <Card.Content>
        {/* Top-aligned, so on a phone the clock stays beside the title while
            the note and the tag run on under it. */}
        <Flex alignItems="flex-start" gap="3">
          <IconTile name="clock" />
          <div>
            <Title as="h3" textSize="4" textWeight="semibold" mb="0">
              Opening hours
            </Title>
            <Paragraph textColor="grey">
              Kitchen closes 30 minutes before
            </Paragraph>
            {status('phone')}
          </div>
          {status('wide')}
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
                      <Span display="block" textSize="7" {...strong}>
                        Today
                      </Span>
                    )}
                  </Table.Th>
                  {/* No left padding: the day's cell pads the gap between
                      the two, and the times keep the width. */}
                  <Table.Td textAlign="right" pl="0" {...pick}>
                    <Span
                      {...strong}
                      textColor={from && !shut ? strong.textColor : 'grey'}
                    >
                      {from && to && !shut
                        ? whole(`${formatTime(from)} to ${formatTime(to)}`)
                        : 'Closed'}
                    </Span>
                    {brunch && !shut && (
                      <Span display="block" textSize="7" textColor="grey">
                        {/* The range moves to a line of its own before it
                            breaks, so a narrow row splits it from "Brunch". */}
                        Brunch{' '}
                        <Span display="inline-block">{whole(brunch)}</Span>
                      </Span>
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
        <Box shadow="shadowless" bgColor="scheme-main-ter" p="3" mb="0">
          <IconText
            iconProps={{
              name: 'snowflake',
              textColor: 'primary',
              colorShade: 'on-scheme',
            }}
            display="inline-flex"
            flexWrap="nowrap"
          >
            Closed December 24 to 26 for the holidays.
          </IconText>
        </Box>
      </Card.Content>
    </Card>
  );
}
