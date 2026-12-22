import {
  Block,
  Box,
  Flex,
  Icon,
  IconButton,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { saveFile } from '../blocks/file-save';
import { chartCsv, type ChartData } from '../chat/parts.ts';

const COLORS = ['info', 'primary', 'success', 'warning'] as const;

/**
 * A chart in a reply: bestax-charts draws it from the figures the reply
 * carries as data, so nothing a model wrote is run or shown as markup. Its
 * foot names it and hands the figures over as a CSV file.
 */
export function ChartOut({ chart }: { chart: ChartData }) {
  return (
    <Box
      hasShadow={false}
      className="is-outlined"
      p="0"
      my="3"
      overflow="hidden"
    >
      <Block p="3" mb="0">
        <BarChart
          label={chart.title}
          data={chart.rows.map(row => ({
            label: row.label,
            ...Object.fromEntries(
              chart.series.map((_, i) => [`s${i}`, row.values[i]])
            ),
          }))}
          dataKey="label"
          series={chart.series.map((label, i) => ({
            name: `s${i}`,
            label,
            color: COLORS[i % COLORS.length],
          }))}
          hasLegend
          height={260}
        />
      </Block>
      <Box
        hasShadow={false}
        radius="radiusless"
        bgColor="scheme-main-bis"
        display="flex"
        alignItems="center"
        gap="3"
        px="3"
        py="2"
        mb="0"
      >
        <Icon name="chart-column" textColor="grey" />
        <Flex flexDirection="column" flexGrow="1" style={{ minWidth: 0 }}>
          <Strong textSize="7">{chart.title}</Strong>
          <Span textSize="7" textColor="grey">
            {chart.note} · drawn by Skimstone
          </Span>
        </Flex>
        <IconButton
          icon={<Icon name="download" />}
          aria-label={`Download ${chart.name}.csv`}
          size="small"
          color="ghost"
          textColor="grey"
          onClick={() =>
            saveFile(`${chart.name}.csv`, chartCsv(chart), 'text/csv')
          }
        />
      </Box>
    </Box>
  );
}
