import { useState } from 'react';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PageBand } from '../composites/PageBand';
import { PostLines } from '../composites/PostLines';
import { Subscribe } from '../composites/Subscribe';
import { useTitle } from '../composites/useTitle';
import { POSTS, TOPICS, type Topic } from '../content';

/** Every post by year, narrowed to a topic, with the sign-up beside them. */
export function Writing() {
  useTitle('Writing');
  const [topic, setTopic] = useState<Topic | 'All'>('All');
  const posts = POSTS.filter(post => topic === 'All' || post.topic === topic);
  const years = [...new Set(posts.map(post => post.date.slice(0, 4)))];
  return (
    <>
      <PageBand
        icon="pen-nib"
        path="~/writing"
        title="Writing"
        text="Notes on caching, releases and maintaining open source, whenever there’s something worth writing down."
      />
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column sizeDesktop="8">
              <Buttons role="group" aria-label="Topic">
                {(['All', ...TOPICS] as const).map(each => (
                  <Button
                    key={each}
                    size="small"
                    isRounded
                    color={each === topic ? 'primary' : undefined}
                    aria-pressed={each === topic}
                    onClick={() => setTopic(each)}
                  >
                    {each}
                  </Button>
                ))}
              </Buttons>
              {years.map(year => (
                <Block key={year} mb="6">
                  <Title as="h2" textSize="5" fontFamily="monospace" mb="2">
                    {year}
                  </Title>
                  <PostLines
                    posts={posts.filter(post => post.date.startsWith(year))}
                  />
                </Block>
              ))}
            </Column>
            <Column>
              <Subscribe />
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
