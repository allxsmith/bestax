import {
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Container,
  DescriptionList,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Link } from 'react-router';
import { Band } from '../blocks/marketing-kit';
import { AreaCard } from '../composites/AreaCard';
import { AttorneyGrid } from '../composites/AttorneyGrid';
import { ConsultButton } from '../composites/ConsultButton';
import { ConsultCta } from '../composites/ConsultCta';
import { IconLine } from '../composites/IconLine';
import { InsightCard } from '../composites/InsightCard';
import { Eyebrow, HeadRow, Lead } from '../composites/Type';
import {
  AREAS,
  ATTORNEYS,
  FIRM,
  INSIGHTS,
  LANGUAGES,
  OFFICES,
} from '../content';
import { ReadingRoom } from '../scenes/reading-room';

/** The opening: the firm's promise on its navy, beside its reading room. */
function Opening() {
  return (
    <Block bgColor="primary" backgroundColorShade="15" relative mb="0">
      <div className="opening-scene">
        <ReadingRoom fit="cover" />
      </div>
      <Section aria-labelledby="opening">
        <Container py="6">
          <Columns gap="6">
            <Column sizeTablet="half">
              <Eyebrow onDark>Since 1987 · {FIRM.city}</Eyebrow>
              <Title
                as="h1"
                id="opening"
                textSize="1"
                textSizeMobile="2"
                textColor="white"
              >
                Steady counsel for families and growing businesses.
              </Title>
              <Lead onDark>
                Wills and estates, family matters, homes, work and disputes.
                Talk it through with one of our attorneys in a free 30-minute
                first consultation.
              </Lead>
              <Buttons mt="5">
                <ConsultButton color="warning" size="medium" />
                <Button
                  as={Link}
                  to="/practice-areas"
                  color="white"
                  isOutlined
                  size="medium"
                >
                  Our practice areas
                </Button>
              </Buttons>
              <Paragraph textSize="7" textColor="primary" colorShade="90">
                <Icon name="phone" textColor="warning" /> Or call {FIRM.phone},
                weekdays 8:30 to 5:30
              </Paragraph>
            </Column>
          </Columns>
        </Container>
      </Section>
    </Block>
  );
}

const FACTS: [string, string][] = [
  ['user-tie', `${ATTORNEYS.length} attorneys, ${AREAS.length} practice areas`],
  ['location-dot', 'Three offices around the bay'],
  ['language', 'Four languages spoken'],
  ['moon', 'Evening meetings on Thursdays'],
];

/** The firm in four short facts, under the opening. */
function Facts() {
  return (
    <Section bgColor="scheme-main-bis" py="5">
      <Container>
        <Grid
          role="list"
          aria-label="The firm at a glance"
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={4}
          gap={3}
        >
          {FACTS.map(([icon, text]) => (
            <Cell key={text} role="listitem">
              <IconLine icon={icon} textWeight="medium">
                {text}
              </IconLine>
            </Cell>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}

/** Who the firm is, beside its facts. */
function TheFirm() {
  return (
    <Section bgColor="scheme-main-bis">
      <Container py="5">
        <Columns isVCentered isDesktop gap="6">
          <Column sizeDesktop="7">
            <Eyebrow>The firm</Eyebrow>
            <Title as="h2" textSize="2" textSizeMobile="3">
              A firm the size of a neighborhood
            </Title>
            <Lead mb="4">
              Eleanor Whitcombe and Samuel Arden opened a two-room office on
              Harbor Street in 1987 so people in {FIRM.city} could talk to a
              lawyer without dreading the bill. We’ve grown to{' '}
              {ATTORNEYS.length} attorneys, and we still work that way.
            </Lead>
            <Lead mb="5">
              You’ll have one attorney who knows your matter, a fee agreed in
              writing before work starts, and replies within one working day.
            </Lead>
            <Button as={Link} to="/attorneys">
              <span>Meet our attorneys</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
          <Column>
            <Box p="5">
              <DescriptionList
                hasDividers
                orientation="horizontal"
                orientationMobile="vertical"
              >
                <DescriptionList.Item
                  label="Founded"
                  value="1987, on Harbor Street"
                />
                <DescriptionList.Item
                  label="Attorneys"
                  value={`${ATTORNEYS.length} across ${AREAS.length} practice areas`}
                />
                <DescriptionList.Item
                  label="Offices"
                  value={OFFICES.map(office => office.name).join(', ')}
                />
                <DescriptionList.Item
                  label="Languages"
                  value={LANGUAGES.join(', ')}
                />
                <DescriptionList.Item
                  label="First meeting"
                  value="Free, 30 minutes"
                />
              </DescriptionList>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

const STEPS = [
  {
    icon: 'phone',
    title: 'Tell us what’s happening',
    text: 'Call or send the form. We check we can act for you before we ask for details.',
  },
  {
    icon: 'comments',
    title: 'A free first meeting',
    text: 'Thirty minutes with an attorney, at an office or by video.',
  },
  {
    icon: 'file-contract',
    title: 'A plan and a fee',
    text: 'What we’ll do, who will do it and what it costs, in writing.',
  },
  {
    icon: 'handshake',
    title: 'We get to work',
    text: 'One attorney as your contact, with updates you can understand.',
  },
];

/** The four steps from a call to the work, each a numbered Box. */
function WorkingWithUs() {
  return (
    <Section bgColor="scheme-main-bis">
      <Container py="5">
        <Block textAlign="centered" mb="5">
          <Eyebrow>Working with us</Eyebrow>
          <Title as="h2" textSize="2" textSizeMobile="3">
            What happens when you call
          </Title>
        </Block>
        <Grid
          role="list"
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={4}
          gap={3}
        >
          {STEPS.map((step, index) => (
            <Cell key={step.title} role="listitem">
              <Box fullHeight mb="0">
                <Flex justifyContent="space-between" alignItems="center">
                  <Icon
                    name={step.icon}
                    size="medium"
                    radius="normal"
                    bgColor="primary"
                    backgroundColorShade="15"
                    textColor="warning"
                  />
                  <Title
                    as="p"
                    textSize="3"
                    textColor="grey"
                    colorShade="light"
                    mb="0"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </Title>
                </Flex>
                <Title as="h3" textSize="5" mt="4" mb="2">
                  {step.title}
                </Title>
                <Paragraph>{step.text}</Paragraph>
              </Box>
            </Cell>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}

export function Home() {
  return (
    <>
      <Opening />
      <Facts />
      <Band>
        <Block py="5" mb="0">
          <HeadRow
            eyebrow="Practice areas"
            title="How we can help"
            link={{ label: 'All practice areas', to: '/practice-areas' }}
          />
          <Grid
            role="list"
            isFixed
            fixedCols={1}
            fixedColsTablet={2}
            fixedColsDesktop={3}
            gap={3}
          >
            {AREAS.map(area => (
              <Cell key={area.slug} role="listitem">
                <AreaCard area={area} />
              </Cell>
            ))}
          </Grid>
        </Block>
      </Band>
      <TheFirm />
      <Band>
        <Block py="5" mb="0">
          <HeadRow
            eyebrow="Our people"
            title="Meet the partners"
            link={{ label: 'All attorneys', to: '/attorneys' }}
          />
          <AttorneyGrid
            people={ATTORNEYS.filter(person => person.title === 'Partner')}
          />
        </Block>
      </Band>
      <WorkingWithUs />
      <Band>
        <Block pt="5" mb="0">
          <HeadRow
            eyebrow="Insights"
            title="Plain-language notes from our attorneys"
            link={{ label: 'All insights', to: '/insights' }}
          />
          <Columns isMultiline>
            {INSIGHTS.slice(0, 3).map(insight => (
              <Column
                key={insight.slug}
                sizeTablet="half"
                sizeDesktop="one-third"
              >
                <InsightCard insight={insight} />
              </Column>
            ))}
          </Columns>
        </Block>
      </Band>
      <ConsultCta />
    </>
  );
}
