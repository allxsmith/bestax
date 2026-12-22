import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Icon,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { StatsBand } from '../blocks/stats-band';
import { Testimonials } from '../blocks/testimonials';
import { WorkGrid } from '../blocks/work-grid';
import { ContactBand } from '../composites/ContactBand';
import { NightBand } from '../composites/PageBand';
import { PostLines } from '../composites/PostLines';
import { ProjectCard } from '../composites/ProjectCard';
import { ProjectPreview } from '../composites/ProjectPreview';
import { useTitle } from '../composites/useTitle';
import { FIGURES, POSTS, PROJECTS, QUOTE, SERVICES, SITE } from '../content';

export function Home() {
  useTitle();
  return (
    <>
      <NightBand size="medium">
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="8" textAlign="centered">
            <Tag isRounded color="primary">
              <Icon
                name="circle"
                size="small"
                textColor="success"
                features="fa-2xs"
              />
              <span>{SITE.open}</span>
            </Tag>
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              textWeight="bold"
              textColor="white"
              mt="4"
            >
              I build the tools developers reach for every day.
            </Title>
            <SubTitle
              as="p"
              textSize="5"
              textColor="primary"
              colorShade="90"
              mt="3"
            >
              I’m Tamsin, a developer-tools engineer. I maintain changelark and
              kettlecache, and I help teams make their builds fast and their
              releases boring.
            </SubTitle>
            <Buttons isCentered mt="5" mb="6">
              <Button
                as={RouterLink}
                to="/projects"
                color="white"
                size="medium"
              >
                <span>See my work</span>
                <Icon name="arrow-right" />
              </Button>
              <Button
                as={RouterLink}
                to="/writing"
                color="white"
                isOutlined
                size="medium"
              >
                <Icon name="pen-nib" />
                <span>Read the blog</span>
              </Button>
            </Buttons>
            <Columns isCentered>
              <Column sizeTablet="10">
                <ProjectPreview preview="terminal" isLarge />
              </Column>
            </Columns>
          </Column>
        </Columns>
      </NightBand>

      <StatsBand figures={FIGURES} />

      <Band aria-labelledby="work">
        <Columns isVCentered>
          <Column>
            <SectionHead
              id="work"
              align="left"
              icon="folder-open"
              eyebrow="Selected work"
              title="Things I built and still look after"
              text="Open source I started, maintain with others, and use every day."
            />
          </Column>
          <Column isNarrow>
            <Button as={RouterLink} to="/projects">
              <span>All projects</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
        </Columns>
        <WorkGrid
          columns={3}
          items={PROJECTS.slice(0, 3)}
          itemKey={project => project.slug}
        >
          {project => <ProjectCard project={project} />}
        </WorkGrid>
      </Band>

      <Band tone="muted" aria-labelledby="help">
        <SectionHead
          id="help"
          icon="handshake"
          eyebrow="How I can help"
          title="Contract work, two projects a year"
          text="Short, focused engagements with a written plan, and tools your team keeps when I leave."
        />
        <FeatureGrid features={SERVICES} />
      </Band>

      <Band aria-labelledby="writing">
        <Columns isDesktop gap="6">
          <Column sizeDesktop="4">
            <SectionHead
              id="writing"
              align="left"
              icon="pen-nib"
              eyebrow="Writing"
              title="Notes from the build log"
              text="On caching, releases and maintaining open source."
            />
            <Button as={RouterLink} to="/writing">
              <span>All posts</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
          <Column>
            <PostLines posts={POSTS.slice(0, 4)} />
          </Column>
        </Columns>
      </Band>

      <Band tone="muted">
        <Block mb="0">
          <Columns isCentered>
            <Column sizeDesktop="8">
              <Testimonials quotes={[QUOTE]} />
            </Column>
          </Columns>
        </Block>
      </Band>

      <ContactBand />
    </>
  );
}
