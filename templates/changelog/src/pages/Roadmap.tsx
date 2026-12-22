import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Link,
  NumberFormatter,
  Section,
  Span,
  SubTitle,
  Tag,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Eyebrow } from '../blocks/marketing-kit';
import { useTitle } from '../composites/useTitle';
import {
  KINDS,
  ROADMAP,
  SHIPPED,
  pathOf,
  type Idea,
  type Kind,
} from '../content';

/** The reader's votes, which last until a reload. Send them to your own service. */
const votedFor = new Set<string>();

/** One idea, with a vote while there is still something to vote for. */
function IdeaCard({ idea }: { idea: Idea }) {
  const [voted, setVoted] = useState(votedFor.has(idea.title));
  const vote = (pressed: boolean) => {
    if (pressed) votedFor.add(idea.title);
    else votedFor.delete(idea.title);
    setVoted(pressed);
  };
  const votes = idea.votes + (voted ? 1 : 0);
  return (
    <Box p="4" mb="3">
      <Flex gap="4">
        {idea.version ? (
          <Flex flexDirection="column" alignItems="center" textSize="7" px="2">
            <Icon name="check" textColor="success" colorShade="on-scheme" />
            <NumberFormatter value={votes} />
          </Flex>
        ) : (
          <ToggleButton
            color="primary"
            size="small"
            pressed={voted}
            onPressedChange={vote}
            aria-label={`Vote for ${idea.title}, ${votes} votes`}
          >
            <Icon name="caret-up" />
            <NumberFormatter value={votes} />
          </ToggleButton>
        )}
        <Block mb="0">
          <Title as="h3" textSize="6" mb="2">
            {idea.title}
          </Title>
          <Flex flexWrap="wrap" alignItems="center" gap="3" textSize="7">
            <Tag>{idea.area}</Tag>
            <Span>
              <Icon name="comment" size="small" /> {idea.comments} comments
            </Span>
            {idea.version && (
              <Link as={RouterLink} to={pathOf(idea.version)}>
                v{idea.version} <Icon name="arrow-right" size="small" />
              </Link>
            )}
          </Flex>
        </Block>
      </Flex>
    </Box>
  );
}

/** What is planned, under way and done, and how much ships each month. */
export function Roadmap() {
  useTitle('Roadmap');
  return (
    <Section>
      <Container>
        <Eyebrow icon="map">Roadmap</Eyebrow>
        <Title as="h1" textSize="2" textSizeMobile="3" mt="3" mb="3">
          What we’re working on
        </Title>
        <SubTitle as="p" textSize="5" mb="6">
          Vote for what you need most. Plans change, so nothing here comes with
          a date.
        </SubTitle>
        <Columns gap="5">
          {ROADMAP.map(({ id, title, icon, color, ideas }) => (
            <Column key={id}>
              <Block
                bgColor={color}
                backgroundColorShade="soft"
                radius="large"
                p="4"
                fullHeight
              >
                <Flex alignItems="center" mb="4">
                  <Title as="h2" textSize="6" mb="0">
                    <Icon name={icon} /> {title}
                  </Title>
                  <Tag ml="auto">{ideas.length}</Tag>
                </Flex>
                {ideas.map(idea => (
                  <IdeaCard key={idea.title} idea={idea} />
                ))}
              </Block>
            </Column>
          ))}
        </Columns>
        <ChartPanel
          title="What shipped each month"
          icon="chart-column"
          note="Every change on the changelog, by kind."
        >
          <BarChart
            label="Changes shipped each month, by kind"
            data={SHIPPED}
            dataKey="month"
            type="stacked"
            series={(Object.keys(KINDS) as Kind[]).map(kind => ({
              name: kind,
              label: KINDS[kind].label,
              color: KINDS[kind].color,
            }))}
            hasLegend
            height={260}
          />
        </ChartPanel>
      </Container>
    </Section>
  );
}
