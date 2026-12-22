import { BarChart } from '@allxsmith/bestax-charts';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Block,
  Box,
  Buttons,
  Column,
  Columns,
  Container,
  Link,
  ListItem,
  Media,
  Paragraph,
  Section,
  Strong,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { AskUs, Faq } from '../blocks/faq';
import { CallButton, ConsultButton } from '../composites/ConsultButton';
import { ConsultCta } from '../composites/ConsultCta';
import { Fees } from '../composites/Fees';
import { IconLine } from '../composites/IconLine';
import { Initials } from '../composites/Initials';
import { PageBand } from '../composites/PageBand';
import { Eyebrow, Lead } from '../composites/Type';
import {
  AREAS,
  FIRM,
  QUESTIONS,
  areaOf,
  attorneysIn,
  type Area,
} from '../content';
import { NotFound } from './NotFound';

/** What the area covers, each in a box of its own. */
function HelpsWith({ items }: { items: string[] }) {
  return (
    <Columns isMultiline gap="3" role="list" aria-label="What we help with">
      {items.map(item => (
        <Column key={item} sizeTablet="half" role="listitem">
          <Box className="is-bordered" hasShadow={false} px="4" py="3" mb="0">
            <IconLine icon="check" textWeight="medium">
              {item}
            </IconLine>
          </Box>
        </Column>
      ))}
    </Columns>
  );
}

/** Beside the words: who to call, who works in the area, and what's near it. */
function Beside({ area }: { area: Area }) {
  return (
    <>
      <Box p="5">
        <Title as="h2" textSize="5" mb="2">
          Talk to an attorney
        </Title>
        <Paragraph mb="4">
          Free 30-minute first consultation, in person or by video.
        </Paragraph>
        <Block mb="2">
          <ConsultButton isFullwidth />
        </Block>
        <CallButton isFullwidth />
      </Box>
      <Box className="is-bordered" hasShadow={false} p="5">
        <Title as="h2" textSize="5" mb="4">
          Attorneys in this area
        </Title>
        <UnorderedList>
          {attorneysIn(area.slug).map(person => (
            <ListItem key={person.slug} mb="3">
              <Media display="flex" alignItems="center">
                <Media.Left mr="3">
                  <Initials name={person.name} size={40} />
                </Media.Left>
                <Media.Content>
                  <Link
                    as={RouterLink}
                    to={`/attorneys/${person.slug}`}
                    textColor="inherit"
                  >
                    <Strong textColor="inherit">{person.name}</Strong>
                  </Link>
                  <Paragraph textSize="7">{person.title}</Paragraph>
                </Media.Content>
              </Media>
            </ListItem>
          ))}
        </UnorderedList>
      </Box>
      <Box hasShadow={false} bgColor="scheme-main-bis" p="5">
        <Title as="h2" textSize="5" mb="3">
          Related areas
        </Title>
        <UnorderedList>
          {area.related.map(slug => (
            <ListItem key={slug} mb="1">
              <Link
                as={RouterLink}
                to={`/practice-areas/${slug}`}
                textColor="primary"
                colorShade="on-scheme"
              >
                {areaOf(slug).short}
              </Link>
            </ListItem>
          ))}
        </UnorderedList>
      </Box>
    </>
  );
}

/** A length of time in words, such as "1 week". */
const inWeeks = (weeks: number) => `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;

/** How long the area's work usually runs, for one that has a usual run. */
function Timing({
  area,
  timing,
}: {
  area: Area;
  timing: NonNullable<Area['timing']>;
}) {
  return (
    <ChartPanel
      title="From first meeting to signing"
      icon="calendar-days"
      level="h2"
    >
      <BarChart
        label={`Weeks from the first meeting to each stage of ${area.short.toLowerCase()} work`}
        description={`${timing.map(({ stage, weeks }) => `${stage}: ${inWeeks(weeks)}`).join(', ')}.`}
        data={timing}
        dataKey="stage"
        orientation="vertical"
        grid="none"
        hasXAxis={false}
        showLabels
        yAxisProps={{ width: 100 }}
        valueFormatter={inWeeks}
        series={[
          { name: 'weeks', label: 'Weeks after the meeting', color: 'primary' },
        ]}
        height={220}
      />
      <ChartNote>
        The usual run of our planning work. Invented figures, for this template.
      </ChartNote>
    </ChartPanel>
  );
}

/** A practice area: what it is, what it covers, what it costs and who does it. */
export function AreaPage() {
  const { slug } = useParams();
  const area = AREAS.find(item => item.slug === slug);
  if (!area) return <NotFound />;
  return (
    <>
      <PageBand
        crumbs={[
          { label: 'Practice areas', to: '/practice-areas' },
          { label: area.short },
        ]}
        eyebrow="Practice area"
        title={area.title}
        lead={area.lead}
        icon={area.icon}
      >
        <Buttons>
          <ConsultButton color="warning">
            Book a free consultation
          </ConsultButton>
          <CallButton color="white" isOutlined />
        </Buttons>
      </PageBand>
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="8">
              <Block mb="6">
                <Title as="h2" textSize="3">
                  Overview
                </Title>
                {area.overview.map(text => (
                  <Lead key={text} mb="4">
                    {text}
                  </Lead>
                ))}
              </Block>
              <Block mb="6">
                <Title as="h2" textSize="3">
                  What we help with
                </Title>
                <HelpsWith items={area.helpsWith} />
              </Block>
              <Block mb="6">
                <Title as="h2" textSize="3" mb="2">
                  Fees
                </Title>
                <Paragraph mb="5">{area.feesNote}</Paragraph>
                <Fees fees={area.fees} />
              </Block>
              {area.timing && <Timing area={area} timing={area.timing} />}
            </Column>
            <Column>
              <Beside area={area} />
            </Column>
          </Columns>
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Faq
            key={area.slug}
            questions={QUESTIONS}
            head={
              <>
                <Eyebrow>Questions</Eyebrow>
                <Title as="h2" textSize="2" textSizeMobile="3">
                  About working with us
                </Title>
              </>
            }
            aside={
              <AskUs icon="phone" title="Something else on your mind?">
                <Paragraph>
                  Call{' '}
                  <Link
                    href={FIRM.phoneHref}
                    textColor="inherit"
                    textTransform="underlined"
                  >
                    {FIRM.phone}
                  </Link>
                  . {FIRM.hours}.
                </Paragraph>
              </AskUs>
            }
          />
        </Container>
      </Section>
      <ConsultCta />
    </>
  );
}
