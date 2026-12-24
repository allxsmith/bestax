import {
  Button,
  Code,
  Column,
  Columns,
  Paragraph,
  Section,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { DocHeading } from '../blocks/doc-parts';
import { IconTile } from '../blocks/marketing-kit';
import { useSiteSearch } from '../blocks/site-search';
import { useTitle } from '../composites/useTitle';
import { SITE, UPTIME } from '../content';

/** Where to ask, and how the hosted dashboard is doing. */
export function Help() {
  useTitle('Get help');
  const search = useSiteSearch();
  return (
    <Section px="5" py="6">
      <article className="doc-page">
        <Title as="h1" textSize="2" textSizeMobile="3" mb="3">
          Get help
        </Title>
        <SubTitle as="p" textSize="5" mb="6">
          Most questions have an answer in the docs already. For the rest, write
          to us.
        </SubTitle>
        <Columns>
          <Column>
            <IconTile name="magnifying-glass" />
            <Title as="h2" textSize="5" mt="4" mb="2">
              Search first
            </Title>
            <Paragraph mb="4">
              Paste the error’s name. The search reads every page.
            </Paragraph>
            <Button onClick={() => search.open()}>Search docs</Button>
          </Column>
          <Column>
            <IconTile name="envelope" />
            <Title as="h2" textSize="5" mt="4" mb="2">
              Write to us
            </Title>
            <Paragraph mb="4">
              Say which version you’re on and what <Code>ferry doctor</Code>{' '}
              prints.
            </Paragraph>
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          </Column>
        </Columns>
        <DocHeading id="status">Service status</DocHeading>
        <Paragraph mb="4">
          The library runs on your own machines. This is the dashboard we host
          for teams who’d rather not run it. <Tag color="success">Running</Tag>
        </Paragraph>
        <ChartPanel
          title="Uptime by month"
          icon="signal"
          figure="100%"
          figureLabel="so far in December"
          level="h3"
        >
          <LineChart
            label="The hosted dashboard’s uptime by month, in percent"
            data={UPTIME}
            dataKey="month"
            series={[{ name: 'uptime', label: 'Uptime', color: 'success' }]}
            yAxisProps={{ domain: [99, 100] }}
            height={220}
          />
        </ChartPanel>
      </article>
    </Section>
  );
}
