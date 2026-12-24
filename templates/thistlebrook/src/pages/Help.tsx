import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Icon,
  Input,
  Menu,
  Paragraph,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { FeatureGrid } from '../blocks/feature-grid';
import { Band } from '../blocks/marketing-kit';
import { ResultsEmpty } from '../blocks/results-bar';
import { ANSWERS, TOPICS, findAnswers } from '../data/help';
import { PLACES } from '../data/places';

const branches = PLACES.filter(({ kind }) => kind === 'branch').length;

const MORE = [
  {
    icon: 'location-dot',
    title: 'Come in',
    text: `${branches} branches in Ashcombe Ford, and someone at each who can help.`,
    footer: <Link to="/branches?kind=branch">Find a branch</Link>,
  },
  {
    icon: 'triangle-exclamation',
    title: 'Something looks wrong',
    text: 'Freeze the card first, then read what to do next.',
    footer: <Link to="/security">What to do</Link>,
  },
  {
    icon: 'file-lines',
    title: 'The small print',
    text: 'What we promise each other, in plain words.',
    footer: <Link to="/legal/account-agreement">Read the agreement</Link>,
  },
];

const count = (answers: number) =>
  `${answers} ${answers === 1 ? 'answer' : 'answers'}`;

export function Help() {
  const [params] = useSearchParams();
  const asked = params.get('topic');
  const topic = TOPICS.some(({ id }) => id === asked) ? asked! : 'all';
  const [text, setText] = useState('');
  const found = findAnswers(text, topic);
  // A phone hides the topics during a search, so the count says which one.
  const picked = TOPICS.find(({ id }) => id === topic);
  const within = picked ? ` in ${picked.name}` : '';
  const topics = [
    { id: 'all', name: 'Everything', icon: 'layer-group' },
    ...TOPICS,
  ];
  return (
    <>
      <Band tone="soft" aria-labelledby="help-title">
        <Columns isCentered>
          <Column sizeDesktop="7" textAlign="centered">
            <Title
              as="h1"
              id="help-title"
              textSize="1"
              textSizeMobile="2"
              mb="5"
            >
              How can we help?
            </Title>
            <Input
              id="help-search"
              type="search"
              size="medium"
              aria-label="Search the answers"
              placeholder="Try lost card"
              iconLeftName="magnifying-glass"
              value={text}
              onChange={event => setText(event.target.value)}
            />
          </Column>
        </Columns>
      </Band>
      <Section>
        <Container>
          <Columns>
            {/* A phone has no room for the topics over what a search found. */}
            <Column
              sizeTablet="4"
              sizeDesktop="3"
              displayMobile={text ? 'none' : undefined}
            >
              <Box p="3">
                <Menu aria-label="Topics">
                  <Menu.List>
                    {topics.map(({ id, name, icon }) => (
                      <Menu.Item
                        key={id}
                        as={Link}
                        to={id === 'all' ? '/help' : `/help?topic=${id}`}
                        preventScrollReset
                        active={id === topic}
                        aria-current={id === topic ? 'true' : undefined}
                      >
                        <Icon name={icon} mr="2" />
                        {name}
                      </Menu.Item>
                    ))}
                  </Menu.List>
                </Menu>
              </Box>
            </Column>
            <Column sizeTablet="8" sizeDesktop="9">
              <Paragraph
                role="status"
                textColor="grey"
                mb={text ? '4' : undefined}
              >
                {text ? `${count(found.length)}${within}` : ''}
              </Paragraph>
              {TOPICS.filter(({ id }) =>
                found.some(answer => answer.topic === id)
              ).map(({ id, name }) => (
                <Block key={id} mb="6">
                  <Title as="h2" textSize="4">
                    {name}
                  </Title>
                  {/* A new search opens on its first answer. */}
                  <Faq
                    key={text}
                    questions={found
                      .filter(answer => answer.topic === id)
                      .map(({ question, answer, link }) => ({
                        question,
                        answer: link ? (
                          <>
                            {answer}
                            <Span display="block" mt="2">
                              <Link to={link.to}>{link.label}</Link>
                            </Span>
                          </>
                        ) : (
                          answer
                        ),
                      }))}
                  />
                </Block>
              ))}
              {found.length === 0 && (
                <ResultsEmpty
                  boxed
                  title="No answer has all of those words"
                  description={
                    topic === 'all'
                      ? `Try one word. There are ${ANSWERS.length} answers here.`
                      : 'Try one word, or look under every topic.'
                  }
                  clearLabel="Clear the search"
                  onClear={() => {
                    setText('');
                    document.getElementById('help-search')?.focus();
                  }}
                >
                  {topic !== 'all' && (
                    <Paragraph>
                      <Link to="/help" preventScrollReset>
                        Look under every topic
                      </Link>
                    </Paragraph>
                  )}
                </ResultsEmpty>
              )}
            </Column>
          </Columns>
          <Title as="h2" textSize="4" mt="5">
            Still stuck?
          </Title>
          <FeatureGrid features={MORE} />
        </Container>
      </Section>
    </>
  );
}
