import { Fragment } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Section,
  Span,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import { LogoRow } from '../blocks/logo-row';
import { IconTile } from '../blocks/marketing-kit';
import { ProjectCard } from '../composites/ProjectCard';
import { ProjectCta } from '../composites/ProjectCta';
import { Quote } from '../composites/Quote';
import { StudioScene } from '../composites/StudioScene';
import { Eyebrow, HeadRow, Lead, SectionTitle } from '../composites/Type';
import {
  CLIENTS,
  FERNWAY_APP_SHARE,
  HOW_WE_WORK,
  PROJECTS,
  SERVICES,
  STUDIO,
} from '../content';

/** The opening: what the studio does, where to start, and its four kinds of work. */
function Opening() {
  return (
    <Section pb="5">
      <Container>
        <Tag
          isRounded
          size="medium"
          backgroundColor="success"
          backgroundColorShade="soft"
        >
          <Icon name="circle" size="small" textSize="7" textColor="success" />
          <Span textColor="success" colorShade="bold">
            Booking new projects from March 2027
          </Span>
        </Tag>
        <Title as="h1" className="is-display-1" textWeight="bold" mt="5">
          We design brands and products people{' '}
          <Span textColor="primary" colorShade="on-scheme">
            remember.
          </Span>
        </Title>
        <Columns isVCentered isDesktop gap="6" mt="5">
          <Column size="7">
            <Lead>
              Owlpine is an independent studio of 24 designers, writers and
              engineers in {STUDIO.city}. We help ambitious teams find their
              voice, then build it into everything they ship.
            </Lead>
            <Buttons mt="5">
              <Button
                as={RouterLink}
                to="/contact"
                color="primary"
                size="medium"
                isRounded
              >
                <span>Start a project</span>
                <Icon name="arrow-right" />
              </Button>
              <Button as={RouterLink} to="/work" size="medium" isRounded>
                See our work
              </Button>
            </Buttons>
          </Column>
          <Column>
            <nav aria-label="What we do">
              {SERVICES.map(service => (
                <Fragment key={service.n}>
                  <Divider my="0" />
                  <Link
                    as={RouterLink}
                    to="/services"
                    display="flex"
                    alignItems="center"
                    gap="4"
                    py="3"
                    textColor="inherit"
                  >
                    <Span textSize="7" textColor="grey">
                      {service.n}
                    </Span>
                    <Title as="p" textSize="5" mb="0" flexGrow="1">
                      {service.title}
                    </Title>
                    <Icon name="arrow-right" textColor="grey" />
                  </Link>
                </Fragment>
              ))}
              <Divider my="0" />
            </nav>
          </Column>
        </Columns>
        <Block mt="6" mb="0">
          <StudioScene />
        </Block>
      </Container>
    </Section>
  );
}

/** The studio's four kinds of work, each with what it hands over. */
function WhatWeDo() {
  return (
    <Section bgColor="scheme-main-bis">
      <Container py="5">
        <Columns isDesktop gap="6">
          <Column size="4">
            <Eyebrow>What we do</Eyebrow>
            <SectionTitle>Four ways we help</SectionTitle>
            <Lead mt="4">
              One studio from the first idea to the launch, so nothing gets lost
              between agencies.
            </Lead>
            <Button as={RouterLink} to="/services" isRounded mt="5">
              <span>Our services</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
          <Column>
            {SERVICES.map(service => (
              <Fragment key={service.n}>
                <Divider my="0" />
                <Flex alignItems="flex-start" gap="5" py="5">
                  <Title
                    as="p"
                    textSize="5"
                    mb="0"
                    flexShrink="0"
                    textColor="primary"
                    colorShade="on-scheme"
                  >
                    {service.n}
                  </Title>
                  <Block mb="0" flexGrow="1">
                    <Title as="h3" textSize="4" mb="2">
                      {service.title}
                    </Title>
                    <Paragraph mb="3">{service.text}</Paragraph>
                    <Tags>
                      {service.deliverables.slice(0, 3).map(item => (
                        <Tag key={item} isRounded>
                          {item}
                        </Tag>
                      ))}
                    </Tags>
                  </Block>
                  <Span displayMobile="none">
                    <IconTile name={service.icon} />
                  </Span>
                </Flex>
              </Fragment>
            ))}
            <Divider my="0" />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

/** The four steps of a project, each a numbered Box. */
function HowWeWork() {
  return (
    <Section>
      <Container py="5">
        <HeadRow eyebrow="How we work" title="From first call to launch day" />
        <Grid
          role="list"
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={4}
          gap={3}
        >
          {HOW_WE_WORK.map((step, index) => (
            <Cell role="listitem" key={step.title}>
              <Box fullHeight mb="0">
                <Flex justifyContent="space-between" alignItems="center">
                  <IconTile name={step.icon} />
                  <Title
                    as="p"
                    textSize="2"
                    mb="0"
                    textColor="grey"
                    colorShade="light"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </Title>
                </Flex>
                <Title as="h3" textSize="4" mt="5" mb="2">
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

const FIGURES: [string, string][] = [
  ['2 taps', 'to a ticket, down from 7'],
  ['4.8', 'average rating from riders'],
];

/** A client's words, beside what the project moved. */
function Proof() {
  return (
    <Section bgColor="scheme-main-bis">
      <Container py="5">
        <Columns isVCentered isDesktop gap="6">
          <Column size="7">
            <Quote name="Ines Marlow" line="Head of product, Fernway">
              Owlpine changed how our whole team talks about the product, not
              just how it looks. Riders noticed in the first week.
            </Quote>
          </Column>
          <Column>
            <Box>
              <Title as="p" textSize="2" mb="1">
                +38%
              </Title>
              <Paragraph mb="3">tickets booked in the app</Paragraph>
              <Sparkline
                label="Share of Fernway tickets booked in the app, by month, October to June, in percent (invented figures)"
                values={FERNWAY_APP_SHARE.map(row => row.share)}
              />
            </Box>
            <Grid isFixed fixedCols={2} gap={3}>
              {FIGURES.map(([figure, label]) => (
                <Cell key={label}>
                  <Box fullHeight mb="0">
                    <Title as="p" textSize="3" mb="1">
                      {figure}
                    </Title>
                    <Paragraph>{label}</Paragraph>
                  </Box>
                </Cell>
              ))}
            </Grid>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

export function Home() {
  const [first, second, third, fourth] = PROJECTS;
  return (
    <>
      <Opening />
      <LogoRow caption="Trusted by teams at" logos={CLIENTS} />
      <Section>
        <Container py="5">
          <HeadRow
            eyebrow="Selected work"
            title="Work we’re proud of"
            link={{ label: 'All projects', to: '/work' }}
          />
          <Columns isMultiline gap="6">
            <Column sizeTablet="7">
              <ProjectCard project={first} row />
            </Column>
            <Column sizeTablet="5">
              <ProjectCard project={second} row />
            </Column>
            <Column sizeTablet="5">
              <ProjectCard project={third} row />
            </Column>
            <Column sizeTablet="7">
              <ProjectCard project={fourth} row />
            </Column>
          </Columns>
        </Container>
      </Section>
      <WhatWeDo />
      <HowWeWork />
      <Proof />
      <ProjectCta />
    </>
  );
}
