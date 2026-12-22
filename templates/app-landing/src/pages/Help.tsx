import { useEffect, useState, type FormEvent } from 'react';
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from 'react-router';
import {
  Block,
  Button,
  Card,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Input,
  Link,
  Paragraph,
  Section,
  SubTitle,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { ContactForm } from '../blocks/contact-form';
import { Faq } from '../blocks/faq';
import { IconTile } from '../blocks/marketing-kit';
import { ANSWERS, SEARCHES, TOPICS } from '../content';

/** The words a search looks in, without the case or the curly quotes. */
const plain = (text: string) => text.toLowerCase().replaceAll('’', "'");

/** The answers with every word of the search in them. */
const search = (query: string) => {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return ANSWERS.filter(({ question, answer }) =>
    words.every(word => plain(`${question} ${answer}`).includes(word))
  );
};

const count = (answers: number) =>
  `${answers} ${answers === 1 ? 'answer' : 'answers'}`;

/** The search over the page. A link to a search fills it in. */
function SearchBand({ query }: { query: string }) {
  const navigate = useNavigate();
  const [text, setText] = useState(query);
  const send = (event: FormEvent) => {
    event.preventDefault();
    const next = text.trim();
    void navigate(
      next ? `/help?q=${encodeURIComponent(next)}#answers` : '/help#answers'
    );
  };
  return (
    <Section
      bgColor="primary"
      backgroundColorShade="soft"
      textAlign="centered"
      className="rain-tinted"
    >
      <Container>
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="7">
            <Title as="h1" textSize="2" textWeight="bold">
              How can we help?
            </Title>
            <SubTitle as="p" textSize="5" mt="3" mb="5">
              Answers from the people who build Rainpip.
            </SubTitle>
            <form role="search" onSubmit={send}>
              <Flex gap="1">
                <div className="rain-grow">
                  <Input
                    type="search"
                    aria-label="Search the help center"
                    placeholder="Search the help center"
                    iconLeftName="magnifying-glass"
                    size="medium"
                    value={text}
                    onChange={event => setText(event.target.value)}
                  />
                </div>
                <Button type="submit" color="primary" size="medium">
                  Search
                </Button>
              </Flex>
            </form>
            <Flex
              justifyContent="center"
              alignItems="center"
              flexWrap="wrap"
              gap="1"
              mt="4"
            >
              <span>Popular:</span>
              <Tags mb="0">
                {SEARCHES.map(one => (
                  <Button
                    key={one}
                    as={RouterLink}
                    to={`/help?q=${encodeURIComponent(one)}#answers`}
                    size="small"
                    className="rain-chip"
                  >
                    {one}
                  </Button>
                ))}
              </Tags>
            </Flex>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

function Topics() {
  return (
    <Columns isMultiline>
      {TOPICS.map(({ key, icon, title, text }) => (
        <Column key={key} sizeTablet="half" sizeDesktop="one-third">
          <Card fullHeight className="rain-topic">
            <Card.Content display="flex" gap="3">
              <IconTile name={icon} />
              <div className="rain-grow">
                <Title as="h2" textSize="6" textWeight="semibold" mb="1">
                  <Link
                    as={RouterLink}
                    to={`/help?topic=${key}#answers`}
                    textColor="inherit"
                    className="rain-topic-link"
                  >
                    {title}
                  </Link>
                </Title>
                <Paragraph>{text}</Paragraph>
                <Paragraph textSize="7" textColor="grey" mt="2">
                  {count(ANSWERS.filter(one => one.topic === key).length)}
                </Paragraph>
              </div>
            </Card.Content>
          </Card>
        </Column>
      ))}
    </Columns>
  );
}

/** Pretends to send a message: a real site posts it to its own server. */
const send = async () => {
  await new Promise(done => setTimeout(done, 600));
  return { reference: 'RP-48213' };
};

/** What the list of answers is, with how many it found for a search. */
const headingOf = (query: string, found: number, topic?: string) => {
  if (!query) return topic ?? 'Popular questions';
  return `${found === 0 ? 'No answers' : count(found)} for “${query}”`;
};

export function Help() {
  const [params] = useSearchParams();
  const { hash, key } = useLocation();
  const type = useNavigationType();
  const query = params.get('q')?.trim() ?? '';
  const topic = TOPICS.find(one => one.key === params.get('topic'));
  const answers = query
    ? search(query)
    : ANSWERS.filter(one => (topic ? one.topic === topic.key : one.isPopular));
  const heading = headingOf(query, answers.length, topic?.title);

  // A search or a topic picked moves focus to its answers, whose heading a
  // screen reader then says. Back, Forward and a first visit don't.
  useEffect(() => {
    if (type !== 'POP' && hash === '#answers')
      document.getElementById('answers-title')?.focus({ preventScroll: true });
  }, [hash, key, type]);

  // The answers someone asked for come before the topics, so on a phone they
  // are in sight rather than under six cards.
  const isAsked = Boolean(query || topic);
  const topics = (
    <Block key="topics" mt={isAsked ? '6' : undefined} mb="0">
      <Topics />
    </Block>
  );
  return (
    <>
      <SearchBand key={query} query={query} />
      <Section>
        <Container>
          {!isAsked && topics}
          <Columns
            key="answers"
            isDesktop
            gapDesktop="6"
            mt={isAsked ? undefined : '6'}
          >
            <Column id="answers">
              <Flex
                justifyContent="space-between"
                alignItems="baseline"
                flexWrap="wrap"
                gap="1"
                mb="4"
              >
                <Title
                  as="h2"
                  id="answers-title"
                  tabIndex={-1}
                  textSize="4"
                  textWeight="bold"
                  mb="0"
                >
                  {heading}
                </Title>
                {isAsked && (
                  <Link as={RouterLink} to="/help#answers">
                    Show popular questions
                  </Link>
                )}
              </Flex>
              {/* Keyed on what it lists, so a new list opens at its first. */}
              {answers.length > 0 ? (
                <Faq key={heading} questions={answers} />
              ) : (
                <Paragraph>
                  Try fewer words, or <Link href="#contact">write to us</Link>.
                </Paragraph>
              )}
            </Column>
            <Column sizeDesktop="5" id="contact">
              <ContactForm
                onSend={send}
                heading={
                  <>
                    <Title as="h2" textSize="4" textWeight="bold" mb="2">
                      <Icon
                        name="headset"
                        textColor="primary"
                        colorShade="on-scheme"
                      />{' '}
                      Still stuck?
                    </Title>
                    <Paragraph mb="4">
                      A person answers within one working day.
                    </Paragraph>
                  </>
                }
                icons={{ name: 'user', email: 'envelope' }}
                topic={{
                  label: 'Topic',
                  options: [
                    ...TOPICS.map(({ key, title }) => ({ value: key, title })),
                    { value: 'other', title: 'Something else' },
                  ],
                }}
                fields={[
                  {
                    name: 'phone',
                    label: 'Phone',
                    kind: 'select',
                    options: ['iPhone', 'Android'],
                    placeholder: 'Which phone?',
                  },
                ]}
                wording={{
                  message: 'Tell us what happened, in a sentence or two.',
                }}
                rows={4}
                isWide
                sent={{
                  text: ({ email }) =>
                    `We’ll reply to ${email} within one working day.`,
                  action: { label: 'Send another', icon: 'rotate-left' },
                }}
              />
            </Column>
          </Columns>
          {isAsked && topics}
        </Container>
      </Section>
    </>
  );
}
