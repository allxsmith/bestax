import { Link as RouterLink, useParams } from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  CopyButton,
  DescriptionList,
  Flex,
  Icon,
  Link,
  Paragraph,
  Section,
  Span,
  SubTitle,
  Tag,
  Tags,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { StatsBand } from '../blocks/stats-band';
import { Steps } from '../blocks/steps';
import { NightBand } from '../composites/PageBand';
import { CodeWindow, Tip } from '../composites/PostBody';
import { ProjectPreview } from '../composites/ProjectPreview';
import { useTitle } from '../composites/useTitle';
import { nextProject, projectAt, short } from '../content';
import { NotFound } from './NotFound';

/** One project's story: the problem, how it works, its releases, the lesson. */
export function ProjectPage() {
  const { slug } = useParams();
  const project = projectAt(slug);
  useTitle(project ? project.slug : 'Page not found');
  if (!project) return <NotFound />;
  const next = nextProject(project);
  return (
    <>
      <NightBand>
        <Breadcrumb className="on-night" aria-label="Where you are">
          <li>
            <RouterLink to="/projects">Projects</RouterLink>
          </li>
          <li className="is-active">
            <a href={`#${project.slug}`} aria-current="page">
              {project.slug}
            </a>
          </li>
        </Breadcrumb>
        <Columns isVCentered isDesktop gap="6">
          <Column>
            <Title
              as="h1"
              id={project.slug}
              textSize="1"
              textSizeMobile="2"
              textWeight="bold"
              textColor="white"
              fontFamily="monospace"
            >
              {project.slug}
            </Title>
            <SubTitle
              as="p"
              textSize="5"
              textColor="primary"
              colorShade="90"
              mt="3"
            >
              {project.story}
            </SubTitle>
            <Tags>
              {project.tags.map(tag => (
                <Tag key={tag} color="primary">
                  {tag}
                </Tag>
              ))}
            </Tags>
            <Buttons>
              <CopyButton
                value={project.install}
                color="white"
                showLabel
                labels={{ copy: 'Copy install' }}
              />
              <Button
                as={RouterLink}
                to="/contact?topic=project"
                color="white"
                isOutlined
              >
                <Icon name="comment" />
                <span>Ask about it</span>
              </Button>
            </Buttons>
          </Column>
          <Column>
            <ProjectPreview preview={project.preview} isLarge />
          </Column>
        </Columns>
      </NightBand>

      <StatsBand
        label={`${project.slug} in numbers`}
        figures={[
          { icon: 'star', value: short(project.stars), label: 'stars' },
          {
            icon: 'download',
            value: short(project.uses.count),
            label:
              project.uses.what === 'a week' ? 'downloads a week' : 'installs',
          },
          {
            icon: 'users',
            value: String(project.contributors),
            label: 'contributors',
          },
          {
            icon: 'calendar',
            value: String(project.since),
            label: 'the year it started',
          },
        ]}
      />

      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="8">
              <Title as="h2" textSize="3">
                The problem
              </Title>
              <Paragraph textSize="5" mb="6">
                {project.problem}
              </Paragraph>

              <Title as="h2" textSize="3">
                How it works
              </Title>
              <Block mb="6">
                <Steps steps={project.steps} label="How it works" />
              </Block>

              <Title as="h2" textSize="3">
                Set up in one file
              </Title>
              <Block mb="6">
                <CodeWindow {...project.config} />
              </Block>

              <Title as="h2" textSize="3">
                Releases
              </Title>
              <Timeline titleAs="h3" color="primary">
                {project.releases.map(release => (
                  <Timeline.Item
                    key={release.title}
                    title={release.title}
                    time={release.time}
                    icon={release.icon}
                  >
                    {release.text}
                  </Timeline.Item>
                ))}
              </Timeline>
            </Column>

            <Column>
              <SectionBox mb="5" title="At a glance" icon="list">
                <DescriptionList hasDividers>
                  <DescriptionList.Item label="Role" value={project.role} />
                  <DescriptionList.Item
                    label="Since"
                    value={String(project.since)}
                  />
                  <DescriptionList.Item
                    label="Language"
                    value={project.language}
                  />
                  <DescriptionList.Item label="License" value="MIT" />
                </DescriptionList>
              </SectionBox>
              <Tip title="What I’d do differently" text={project.lesson} />
              <Box>
                <Flex justifyContent="space-between" alignItems="center">
                  <div>
                    <Span display="block" textSize="7">
                      Next project
                    </Span>
                    <Link
                      as={RouterLink}
                      to={`/projects/${next.slug}`}
                      fontFamily="monospace"
                      textWeight="semibold"
                      textSize="5"
                      textColor="primary"
                      colorShade="on-scheme"
                    >
                      {next.slug}
                    </Link>
                  </div>
                  <Icon
                    name="arrow-right"
                    textColor="primary"
                    colorShade="on-scheme"
                  />
                </Flex>
              </Box>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
