import { Link as RouterLink, useParams } from 'react-router';
import {
  Breadcrumb,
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
  Strong,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaletteCover, WorkCard, WorkTitle } from '../blocks/work-grid';
import {
  FernwayCharts,
  FernwayPalette,
  FernwayStory,
} from '../composites/FernwayStudy';
import { ProjectCta } from '../composites/ProjectCta';
import { Quote } from '../composites/Quote';
import { Ticket } from '../composites/Ticket';
import { Lead, PageTitle } from '../composites/Type';
import { KIND_LABEL, PROJECTS } from '../content';
import { NotFound } from './NotFound';

/**
 * One project's case study, at `/work/<slug>`: its cover, the facts, what it
 * moved and the next project. Fernway's, the studio's newest, also tells
 * the story, shows the ticket and charts the months around its launch.
 */
export function CaseStudy() {
  const { slug } = useParams();
  const index = PROJECTS.findIndex(project => project.slug === slug);
  if (index < 0) return <NotFound />;
  const project = PROJECTS[index];
  const next = PROJECTS[(index + 1) % PROJECTS.length];
  const full = project.slug === 'fernway';
  const facts = [
    ['Client', project.client],
    ['Year', String(project.year)],
    ['Services', project.services],
    ['Team', project.team],
  ];
  return (
    <>
      <Section pb="5">
        <Container>
          <Breadcrumb>
            <li>
              <RouterLink to="/work">Work</RouterLink>
            </li>
            <li className="is-active">
              <a aria-current="page" href="#main">
                {project.client}
              </a>
            </li>
          </Breadcrumb>
          <Tags mb="3">
            <Tag
              isRounded
              backgroundColor="primary"
              backgroundColorShade="soft"
            >
              <Icon
                name={project.icon}
                size="small"
                textColor="primary"
                colorShade="on-scheme"
              />
              <Span textColor="primary" colorShade="bold">
                {project.client}
              </Span>
            </Tag>
            {project.kinds.map(kind => (
              <Tag key={kind} isRounded>
                {KIND_LABEL[kind]}
              </Tag>
            ))}
          </Tags>
          <PageTitle>{project.title}</PageTitle>
          <Lead mt="4">{project.summary}</Lead>
        </Container>
      </Section>
      <Section pt="0">
        <Container>
          <PaletteCover
            tone={project.tone}
            icon={project.icon}
            wordmark={project.client}
            line={project.line}
            size="hero"
          />
          <Divider mt="5" mb="4" />
          <Grid
            role="list"
            aria-label="About the project"
            isFixed
            fixedCols={2}
            fixedColsDesktop={4}
            gap={3}
          >
            {facts.map(([label, value]) => (
              <Cell key={label} role="listitem">
                <Paragraph textSize="7" textColor="grey">
                  {label}
                </Paragraph>
                <Strong>{value}</Strong>
              </Cell>
            ))}
          </Grid>
          <Divider mt="4" mb="0" />
        </Container>
      </Section>
      {full && <FernwayStory />}
      {full && (
        <Section>
          <Container py="5">
            <Columns isVCentered isDesktop gap="6">
              <Column>
                <FernwayPalette />
              </Column>
              <Column size="5">
                <Ticket />
              </Column>
            </Columns>
          </Container>
        </Section>
      )}
      <Section bgColor="primary" backgroundColorShade="15" textColor="white">
        <Container>
          <Title as="h2" textSize="4" textColor="white">
            What changed
          </Title>
          <Grid role="list" isFixed fixedCols={2} fixedColsDesktop={4} gap={3}>
            {project.results.map(([figure, label]) => (
              <Cell key={label} role="listitem">
                <Title as="p" textSize="2" textColor="white" mb="2">
                  {figure}
                </Title>
                <Paragraph textColor="primary" colorShade="90">
                  {label}
                </Paragraph>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
      {full && <FernwayCharts />}
      {full && (
        <Section>
          <Container py="5">
            <Columns isCentered>
              <Column sizeDesktop="8" textAlign="centered">
                <Quote
                  name="Ines Marlow"
                  line="Head of product, Fernway"
                  centered
                >
                  They spent two weeks on our trains before drawing a thing. It
                  shows in every screen.
                </Quote>
              </Column>
            </Columns>
          </Container>
        </Section>
      )}
      <Section>
        <Container>
          <Flex justifyContent="space-between" alignItems="center" mb="4">
            <Title
              as="h2"
              textSize="7"
              textWeight="semibold"
              textTransform="uppercase"
              textColor="grey"
              mb="0"
            >
              Next project
            </Title>
            <Link
              as={RouterLink}
              to="/work"
              textSize="7"
              textWeight="semibold"
              textColor="primary"
              colorShade="on-scheme"
            >
              All projects
            </Link>
          </Flex>
          <WorkCard
            to={`/work/${next.slug}`}
            cover={
              <PaletteCover
                tone={next.tone}
                icon={next.icon}
                wordmark={next.client}
                line={next.line}
                size="hero"
              />
            }
          >
            <WorkTitle to={`/work/${next.slug}`} arrow>
              {next.title}
            </WorkTitle>
          </WorkCard>
        </Container>
      </Section>
      <ProjectCta />
    </>
  );
}
