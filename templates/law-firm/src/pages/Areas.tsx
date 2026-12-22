import { BarChart } from '@allxsmith/bestax-charts';
import {
  Block,
  Box,
  Buttons,
  Cell,
  Column,
  Columns,
  Container,
  Grid,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { AreaCard } from '../composites/AreaCard';
import { CallButton, ConsultButton } from '../composites/ConsultButton';
import { ConsultCta } from '../composites/ConsultCta';
import { PageBand } from '../composites/PageBand';
import { AREAS, FIRM, MEETINGS, type Area } from '../content';

/** One of the page's two groups of areas. */
function Group({
  group,
  title,
  text,
}: {
  group: Area['group'];
  title: string;
  text: string;
}) {
  return (
    <Block mb="6">
      <Title as="h2" textSize="3" mb="2">
        {title}
      </Title>
      <Paragraph mb="5">{text}</Paragraph>
      <Grid
        role="list"
        aria-label={title}
        isFixed
        fixedCols={1}
        fixedColsTablet={2}
        gap={3}
      >
        {AREAS.filter(area => area.group === group).map(area => (
          <Cell key={area.slug} role="listitem">
            <AreaCard area={area} hasTeam />
          </Cell>
        ))}
      </Grid>
    </Block>
  );
}

export function Areas() {
  return (
    <>
      <PageBand
        crumbs={[{ label: 'Practice areas' }]}
        eyebrow="What we do"
        title="Practice areas"
        lead={`Six teams, each led by a senior attorney, for the legal questions people and businesses in ${FIRM.city} bring us most.`}
      />
      <Section>
        <Container>
          <Group
            group="people"
            title="For people and families"
            text="Life’s big moments, and the paperwork that comes with them."
          />
          <Group
            group="business"
            title="For businesses"
            text="From the first contract to the day you sell, and the disagreements in between."
          />
          <Columns isDesktop>
            <Column sizeDesktop="7">
              <ChartPanel
                title="What people came to us about in 2025"
                icon="comments"
                level="h2"
                fullHeight
              >
                <BarChart
                  label="First meetings the firm held in 2025, by practice area"
                  description="Estate planning led with 312 first meetings, then real estate with 264 and family law with 231. Business had 148, employment 126 and disputes 94."
                  data={MEETINGS}
                  dataKey="area"
                  orientation="vertical"
                  grid="none"
                  hasXAxis={false}
                  showLabels
                  yAxisProps={{ width: 120 }}
                  // Room for the longest bar's label.
                  chartProps={{ margin: { right: 36 } }}
                  series={[
                    {
                      name: 'meetings',
                      label: 'First meetings',
                      color: 'primary',
                    },
                  ]}
                  height={280}
                />
                <ChartNote>
                  First meetings held. Invented figures, for this template.
                </ChartNote>
              </ChartPanel>
            </Column>
            <Column>
              <Box
                hasShadow={false}
                bgColor="warning"
                backgroundColorShade="soft"
                fullHeight
                p="5"
              >
                <Title as="h2" textSize="4">
                  Not sure which area fits?
                </Title>
                <Paragraph textColor="warning" colorShade="bold" mb="5">
                  Tell us what’s happening in a few lines, and we’ll put you in
                  touch with the right attorney.
                </Paragraph>
                <Buttons>
                  <ConsultButton />
                  <CallButton />
                </Buttons>
              </Box>
            </Column>
          </Columns>
        </Container>
      </Section>
      <ConsultCta />
    </>
  );
}
