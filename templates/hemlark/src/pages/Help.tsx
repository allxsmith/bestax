import { useState } from 'react';
import {
  Link,
  useLocation,
  useSearchParams,
  type Location,
} from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Input,
  Paragraph,
  Section,
  Strong,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from '../blocks/faq';
import { Eyebrow, IconTile } from '../blocks/marketing-kit';
import { ResultsEmpty } from '../blocks/results-bar';
import { Steps } from '../blocks/steps';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn } from '../composites/focus';
import { WriteToUs } from '../composites/WriteToUs';
import { ANSWERS, TOPICS } from '../data/help';
import { SHOP } from '../data/store';

const REPAIR = [
  {
    icon: 'comment-dots',
    title: 'Ask',
    text: 'Book a repair from your order, or with the batch number inside the piece.',
  },
  {
    icon: 'box',
    title: 'Mail it',
    text: 'Pop it in any bag with the prepaid label we email.',
  },
  {
    icon: 'scissors',
    title: 'It comes home',
    text: 'Seams, buttons, tears and cuffs, mended and back in about two weeks.',
  },
];

/** Help: a search over the answers, how a repair works, and a form that reaches a person. */
export function Help() {
  const [params, setParams] = useSearchParams();
  const topic = TOPICS.find(each => each.topic === params.get('topic'))?.topic;
  const { key, state } = useLocation() as Location<{ filtered?: true } | null>;
  // Each visit brings its own search, such as an answer picked in the shop's
  // search while this page is already open.
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [visit, setVisit] = useState(key);
  if (visit !== key) {
    setVisit(key);
    setQuery(params.get('q') ?? '');
  }
  // The form fills in again only for a link from an order, so what someone
  // has written outlives the topics and the footer's links.
  const order = params.get('order') ?? '';
  const asks = order && !state?.filtered ? `${order}/${topic ?? ''}` : '';
  const [filled, setFilled] = useState(asks);
  if (asks && asks !== filled) setFilled(asks);
  const words = query.trim().toLowerCase();
  const found = ANSWERS.filter(
    each =>
      (!topic || each.topic === topic) &&
      `${each.question} ${each.answer}`.toLowerCase().includes(words)
  );
  const show = (next: { topic?: string; query: string }) => {
    const kept = new URLSearchParams(params);
    kept.delete('topic');
    kept.delete('q');
    if (next.topic) kept.set('topic', next.topic);
    if (next.query) kept.set('q', next.query);
    setParams(kept, {
      replace: true,
      preventScrollReset: true,
      state: { filtered: true },
    });
  };
  return (
    <>
      <Section bgColor="scheme-main-bis">
        <Container breakpoint="tablet" isMax>
          <DisplayTitle as="h1" textSize="1" textAlign="centered" mb="3">
            How can we help?
          </DisplayTitle>
          <Paragraph textAlign="centered" mb="5">
            Answers on shipping, returns, sizing and repairs.
          </Paragraph>
          <Input
            id="help-search"
            type="search"
            size="medium"
            aria-label="Search help"
            placeholder="Search help, such as “label”"
            iconLeftName="magnifying-glass"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </Container>
      </Section>
      <Section>
        <Container>
          <Columns isMobile isMultiline gap="4">
            {TOPICS.map(each => (
              <Column
                key={each.topic}
                sizeMobile="half"
                sizeTablet="one-quarter"
              >
                <Box fullHeight>
                  <IconTile name={each.icon} />
                  <Strong display="block" mt="4">
                    {each.topic}
                  </Strong>
                  <Paragraph textSize="7" mb="3">
                    {each.text}
                  </Paragraph>
                  <Button
                    size="small"
                    aria-pressed={topic === each.topic}
                    color={topic === each.topic ? 'primary' : undefined}
                    aria-label={`Answers on ${each.topic.toLowerCase()}`}
                    onClick={() =>
                      show({
                        topic: topic === each.topic ? undefined : each.topic,
                        query,
                      })
                    }
                  >
                    Answers
                  </Button>
                </Box>
              </Column>
            ))}
          </Columns>
        </Container>
      </Section>
      <Section>
        <Container>
          {found.length > 0 ? (
            <Faq
              key={`${topic ?? ''}/${words}`}
              questions={found}
              head={
                <>
                  <Eyebrow icon="circle-question">
                    {topic ?? 'Questions'}
                  </Eyebrow>
                  <DisplayTitle as="h2" textSize="2" mt="3" mb="3">
                    Questions, answered
                  </DisplayTitle>
                  <Paragraph mb="5">
                    The ones we hear most. Anything else, write to us.
                  </Paragraph>
                </>
              }
              aside={
                <AskUs icon="envelope" title="Still stuck?">
                  <Paragraph mb="3">
                    Write to {SHOP.email}. A person answers within a working
                    day.
                  </Paragraph>
                  <Button as={Link} to="/help#write" size="small">
                    Write to us
                  </Button>
                </AskUs>
              }
            />
          ) : (
            <ResultsEmpty
              boxed
              icon="circle-question"
              title={`No answer mentions “${query.trim()}”`}
              description="Try another word, or write to us below."
              clearLabel="Show every question"
              onClear={() => {
                show({ query: '' });
                focusOn('help-search');
              }}
            />
          )}
        </Container>
      </Section>
      <Section id="repairs">
        <Container>
          <DisplayTitle as="h2" textSize="2" mb="5">
            How a repair works
          </DisplayTitle>
          <Steps steps={REPAIR} label="How a repair works" />
        </Container>
      </Section>
      <Section id="write" bgColor="scheme-main-bis">
        <Container breakpoint="tablet" isMax>
          <WriteToUs key={filled} topic={topic} order={order} />
        </Container>
      </Section>
    </>
  );
}
