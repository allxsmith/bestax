import { useState } from 'react';
import { useParams } from 'react-router';
import {
  Avatar,
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Paragraph,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Kicker } from '../blocks/article';
import { PostList } from '../blocks/post-list';
import { ChartPanel } from '../blocks/chart-panel';
import { BarChart } from '@allxsmith/bestax-charts';
import { SectionTitle } from '../composites/SectionTitle';
import { toPost } from '../composites/StoryArt';
import { useTitle } from '../composites/useTitle';
import { storiesBy, writerOf, type Writer } from '../content';
import { NotFound } from './NotFound';

/** Following a writer lasts as long as the page: hand it to your accounts. */
function Follow({ writer }: { writer: Writer }) {
  const [following, setFollowing] = useState(false);
  return (
    <Button
      color="primary"
      isOutlined={following}
      aria-pressed={following}
      onClick={() => setFollowing(!following)}
    >
      <Icon name={following ? 'check' : 'bell'} />
      <span>
        {following ? 'Following' : `Follow ${writer.name.split(' ')[0]}`}
      </span>
    </Button>
  );
}

/** A writer: who they are, what they write about, and everything of theirs. */
export function WriterPage() {
  const { writer: id = '' } = useParams();
  const writer = writerOf(id);
  useTitle(writer?.name);
  if (!writer) return <NotFound />;
  const stories = storiesBy(writer.id);
  // How each piece was read this week, most read first, under a short
  // form of its title so the bars keep their room.
  const reads = [...stories]
    .sort((a, b) => b.reads - a.reads)
    .map(story => ({
      piece:
        story.title.length > 22 ? `${story.title.slice(0, 21)}…` : story.title,
      reads: story.reads,
    }));
  return (
    <>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Columns isVCentered gap="6">
            <Column isNarrow>
              <Avatar name={writer.name} size="128x128" color="primary" />
            </Column>
            <Column>
              <Kicker>{writer.role}</Kicker>
              <Title
                as="h1"
                textSize="1"
                textSizeMobile="2"
                textWeight="semibold"
                fontFamily="secondary"
                isSpaced
              >
                {writer.name}
              </Title>
              <Paragraph textSize="5" fontFamily="secondary" mb="3">
                {writer.bio}
              </Paragraph>
              <Paragraph textSize="7" textColor="grey" mb="4">
                <Icon name="location-dot" size="small" /> {writer.home}
                <Span mx="2">·</Span>
                Writing for Inkhollow since {writer.since}
              </Paragraph>
              <Follow key={writer.id} writer={writer} />
            </Column>
          </Columns>
        </Container>
      </Section>
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column size="8" aria-labelledby="by-writer">
              <SectionTitle id="by-writer">
                By {writer.name.split(' ')[0]}
              </SectionTitle>
              <PostList
                layout="rows"
                posts={stories.map(story => toPost(story, { thumb: true }))}
                family="secondary"
                headingLevel="h3"
              />
            </Column>
            {reads.length > 1 && (
              <Column>
                <ChartPanel
                  title="Read this week"
                  figure={reads
                    .reduce((sum, row) => sum + row.reads, 0)
                    .toLocaleString('en-US')}
                  figureLabel="reads"
                >
                  <BarChart
                    label={`How many times each of ${writer.name}’s pieces was read this week`}
                    orientation="vertical"
                    data={reads}
                    dataKey="piece"
                    series={[
                      { name: 'reads', label: 'Reads', color: 'primary' },
                    ]}
                    yAxisProps={{ width: 150 }}
                    height={60 + reads.length * 44}
                  />
                </ChartPanel>
              </Column>
            )}
          </Columns>
        </Container>
      </Section>
    </>
  );
}
