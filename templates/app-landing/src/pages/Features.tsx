import { Block, Container, Section } from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { Details } from '../composites/Details';
import { DownloadBand } from '../composites/DownloadBand';
import { PageHead } from '../composites/PageHead';
import { ToolRow } from '../composites/ToolRow';
import {
  DETAILS,
  MONSTERA_LUX,
  MORE_DETAILS,
  TOOLS,
  WINDOW_LIGHT,
} from '../content';

/** What the light meter saw at one window, and when it was too dim. */
function WindowYear() {
  const dim = WINDOW_LIGHT.filter(({ lux }) => lux < MONSTERA_LUX).length;
  return (
    <ChartPanel
      icon="lightbulb"
      title="One window, over a year"
      note="Midday light 3 feet back from an east window, as the light meter reads it"
      figure={`${dim} months`}
      figureLabel="too dim for a monstera, so Rainpip says when to move it closer"
    >
      <LineChart
        label="Midday light by month, in lux"
        description={`Light at the window peaks in June and falls under the ${MONSTERA_LUX.toLocaleString('en-US')} lux a monstera needs from November to January.`}
        data={WINDOW_LIGHT}
        dataKey="month"
        series={[{ name: 'lux', label: 'Light', color: 'info' }]}
        referenceLines={[
          {
            y: MONSTERA_LUX,
            label: 'What a monstera needs',
            labelPosition: 'insideTop',
            color: 'grey',
          },
        ]}
        valueFormatter={value => `${value.toLocaleString('en-US')} lux`}
        yAxisProps={{ width: 72 }}
        height={260}
      />
    </ChartPanel>
  );
}

export function Features() {
  return (
    <>
      <PageHead
        icon="seedling"
        eyebrow="Features"
        title="Made for plant people, and people who forget"
        text="Rainpip does four big things well, and a dozen small ones you’ll notice on a busy week."
      />
      <Section>
        <Container>
          {TOOLS.map((tool, index) => (
            <Block key={tool.key} id={tool.key} className="rain-tool">
              <ToolRow tool={tool} isFlipped={index % 2 === 1} />
              {tool.key === 'light' && (
                <Block mt="6" mb="0">
                  <WindowYear />
                </Block>
              )}
            </Block>
          ))}
        </Container>
      </Section>
      <Band tone="muted" aria-labelledby="small-things">
        <SectionHead
          id="small-things"
          icon="wand-magic-sparkles"
          eyebrow="And the small things"
          title="The details that save a plant"
        />
        <Details items={[...DETAILS, ...MORE_DETAILS]} />
      </Band>
      <DownloadBand />
    </>
  );
}
