import { AreaChart } from '@allxsmith/bestax-charts';
import {
  Box,
  Cell,
  Flex,
  Grid,
  Icon,
  IconButton,
  IconText,
  Progress,
  SegmentedControl,
  Span,
  Stat,
  Stats,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { VISITORS } from '../content';

const TOP_PAGES: [string, number][] = [
  ['/', 18210],
  ['/books/the-quiet-tide', 9420],
  ['/events', 6105],
  ['/gift-cards', 3990],
];

const TOP_SOURCES: [string, number][] = [
  ['Search', 21840],
  ['Direct', 12360],
  ['Newsletter', 7215],
  ['Social', 4102],
];

/** A ranked list, each row a name, its count, and a Progress bar against the first. */
function TopList({
  icon,
  title,
  rows,
}: {
  icon: string;
  title: string;
  rows: [string, number][];
}) {
  const top = rows[0][1];
  return (
    <Box shadow="shadowless" p="0" mb="0" bgColor="inherit">
      <IconText
        iconProps={{ name: icon, textColor: 'grey' }}
        display="inline-flex"
        flexWrap="nowrap"
        textWeight="semibold"
        mb="3"
      >
        {title}
      </IconText>
      {rows.map(([label, count]) => (
        <Box key={label} shadow="shadowless" p="0" mb="3" bgColor="inherit">
          <Flex justifyContent="space-between">
            <Span>{label}</Span>
            <Strong>{count.toLocaleString('en-US')}</Strong>
          </Flex>
          <Progress
            value={count}
            max={top}
            color="primary"
            size="small"
            mb="0"
            aria-label={`${label}: ${count} visitors`}
          />
        </Box>
      ))}
    </Box>
  );
}

/**
 * What Stargauge's dashboard looks like, drawn from components: a site's
 * figures as Stats, its month of visitors as a bestax-charts AreaChart, and
 * its top pages and sources as Progress bars, in a Box dressed as a window.
 */
export function ProductPreview() {
  return (
    <Box p="0" overflow="clipped">
      <Box
        shadow="shadowless"
        bgColor="scheme-main-bis"
        px="4"
        py="3"
        mb="0"
        radius="radiusless"
      >
        <Flex alignItems="center" gap="3">
          <Span
            textColor="dark"
            colorShade="soft"
            textSize="7"
            aria-hidden="true"
          >
            <Icon name="circle" size="small" />
            <Icon name="circle" size="small" />
            <Icon name="circle" size="small" />
          </Span>
          <Tag visibilityMobile="hidden">
            <Icon name="lock" size="small" />
            <span>app.stargauge.example/fernhillbooks.example</span>
          </Tag>
        </Flex>
      </Box>
      <Box shadow="shadowless" p="5" mb="0" bgColor="inherit">
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="3"
          mb="5"
        >
          <Flex alignItems="center" gap="2" flexWrap="wrap">
            <Icon name="globe" textColor="grey" />
            <Strong>fernhillbooks.example</Strong>
            <Tag
              isRounded
              backgroundColor="success"
              backgroundColorShade="soft"
            >
              <Icon name="circle" size="small" textColor="success" />
              <Span textColor="success" colorShade="on-scheme">
                23 online now
              </Span>
            </Tag>
          </Flex>
          {/* The periods never wrap among themselves: the export button
              sits close, and wraps under them before they would. */}
          <Flex alignItems="center" gap="1" flexWrap="wrap">
            <SegmentedControl
              aria-label="Period"
              color="primary"
              size="small"
              defaultValue="30"
              flexShrink="0"
            >
              <SegmentedControl.Segment value="1">
                Today
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="7">
                7 days
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="30">
                30 days
              </SegmentedControl.Segment>
            </SegmentedControl>
            <IconButton
              icon={<Icon name="download" />}
              aria-label="Export as CSV"
              size="small"
            />
          </Flex>
        </Flex>
        <Stats minCol={5} gap={4}>
          <Stat
            label="Unique visitors"
            value={48210}
            locale="en-US"
            change={0.124}
            description="on last month"
          />
          <Stat
            label="Pageviews"
            value={131904}
            locale="en-US"
            change={0.081}
            description="on last month"
          />
          <Stat
            label="Bounce rate"
            value={0.38}
            locale="en-US"
            format={{ style: 'percent' }}
            change={-0.032}
            changeColor="success"
            description="on last month"
          />
          <Stat
            label="Visit length"
            value="2m 41s"
            change={0.004}
            description="on last month"
          />
        </Stats>
        <Box shadow="shadowless" p="0" my="5" bgColor="inherit">
          <AreaChart
            label="Unique visitors a day, last 30 days"
            data={VISITORS}
            dataKey="day"
            series={[{ name: 'visitors', label: 'Visitors', color: 'primary' }]}
            valueFormatter={value => Number(value).toLocaleString('en-US')}
            height={220}
          />
        </Box>
        <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={6}>
          <Cell>
            <TopList icon="file-lines" title="Top pages" rows={TOP_PAGES} />
          </Cell>
          <Cell>
            <TopList icon="signs-post" title="Top sources" rows={TOP_SOURCES} />
          </Cell>
        </Grid>
      </Box>
    </Box>
  );
}
