import {
  Avatar,
  Column,
  Columns,
  Container,
  Content,
  Flex,
  Icon,
  Paragraph,
  Section,
  Strong,
  Tag,
  Tags,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { PageBand } from '../composites/PageBand';
import { useTitle } from '../composites/useTitle';
import { JOBS, NOW, SITE, SKILLS, TALKS } from '../content';

export function About() {
  useTitle('About');
  return (
    <>
      <PageBand
        icon="user"
        path="whoami"
        title="About me"
        text="Twelve years of writing software, the last six of them on the tools other engineers use."
      />
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="8">
              <Flex alignItems="center" gap="4" mb="5">
                <Avatar name={SITE.name} size="96x96" color="primary" />
                <div>
                  <Title as="h2" textSize="4" mb="1">
                    {SITE.name}
                  </Title>
                  <Paragraph>Staff engineer, developer experience</Paragraph>
                  <Paragraph textSize="7">
                    <Icon name="location-dot" size="small" /> Remote, US Eastern
                  </Paragraph>
                </div>
              </Flex>
              <Content size="medium">
                <p>
                  I started out building web apps for clients, and kept noticing
                  that the slowest part of every project was the tooling around
                  it: the build, the tests, the release. So I started fixing
                  that instead.
                </p>
                <p>
                  Today I lead developer experience at Quarrylight, maintain a
                  handful of open source tools, and take on two contract
                  projects a year. I write about what I learn, mostly so I can
                  find it again.
                </p>
              </Content>
              <Title as="h2" textSize="3" mt="6">
                Experience
              </Title>
              <Timeline titleAs="h3" active={0} color="primary">
                {JOBS.map(job => (
                  <Timeline.Item
                    key={job.title}
                    title={job.title}
                    time={job.time}
                    icon={job.icon}
                  >
                    {job.text}
                  </Timeline.Item>
                ))}
              </Timeline>
            </Column>

            <Column>
              <SectionBox mb="5" title="Now" icon="mug-hot">
                {NOW.map(({ icon, text }) => (
                  <Flex key={text} gap="2" mb="3">
                    <Icon name={icon} />
                    <span>{text}</span>
                  </Flex>
                ))}
              </SectionBox>
              <SectionBox mb="5" title="What I work with" icon="toolbox">
                {SKILLS.map(({ title, tags }) => (
                  <div key={title}>
                    <Paragraph textSize="7" mb="2">
                      {title}
                    </Paragraph>
                    <Tags>
                      {tags.map(tag => (
                        <Tag key={tag}>{tag}</Tag>
                      ))}
                    </Tags>
                  </div>
                ))}
              </SectionBox>
              <SectionBox mb="5" title="Speaking" icon="microphone">
                {TALKS.map(({ title, line }) => (
                  <Paragraph key={title} mb="3">
                    <Strong display="block">{title}</Strong>
                    {line}
                  </Paragraph>
                ))}
              </SectionBox>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
