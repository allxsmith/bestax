import {
  Column,
  Columns,
  Container,
  Icon,
  Paragraph,
  Section,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { AskUs, Faq } from '../blocks/faq';
import { StatsBand } from '../blocks/stats-band';
import { Steps } from '../blocks/steps';
import { FIGURES, MONTHLY, QUESTIONS, SHOW, STEPS } from '../content';

/** What the show is, in numbers and a chart, how one gets made, and questions. */
export function About() {
  return (
    <>
      <Section>
        <Container>
          <Columns>
            <Column sizeTablet="10" sizeDesktop="7">
              <Tag isRounded>
                <Icon name="microphone-lines" />
                <span>About the show</span>
              </Tag>
              <Title as="h1" textSize="2" mt="3" isSpaced>
                {SHOW.line}
              </Title>
              <Paragraph textSize="5">
                Each episode, a musician brings one song and the files that made
                it: voice memos, demos, stems, the take they almost used. We
                play them in order and ask why each change happened.
              </Paragraph>
            </Column>
          </Columns>
          <StatsBand
            tone="soft"
            figures={FIGURES}
            label="The show in numbers"
          />
        </Container>
      </Section>
      <Section pt="0">
        <Container>
          <ChartPanel
            title="Listens a month"
            icon="chart-line"
            figure="120,000"
            figureLabel="in December, twice January’s"
          >
            <AreaChart
              label="Listens to the whole show in each month of 2026"
              data={MONTHLY}
              dataKey="month"
              series={[{ name: 'listens', label: 'Listens', color: 'primary' }]}
              hasGradient
              height={260}
            />
            <ChartNote>
              Season 2 came out in April and May, and season 3 began in October.
            </ChartNote>
          </ChartPanel>
        </Container>
      </Section>
      <Section pt="0">
        <Container>
          <Title as="h2" textSize="3">
            How an episode gets made
          </Title>
          <Steps
            steps={STEPS}
            headingLevel="h3"
            label="How an episode gets made"
          />
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Faq
            questions={QUESTIONS}
            head={
              <Title as="h2" textSize="3">
                Questions
              </Title>
            }
            aside={
              <AskUs icon="envelope" title="Something else?">
                Write to <a href={`mailto:${SHOW.email}`}>{SHOW.email}</a>.
              </AskUs>
            }
          />
        </Container>
      </Section>
    </>
  );
}
