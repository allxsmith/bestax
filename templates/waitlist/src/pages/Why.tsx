import {
  Avatar,
  Box,
  Column,
  Columns,
  Container,
  Flex,
  Paragraph,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Article, PullQuote } from '../blocks/article';
import { Eyebrow } from '../blocks/marketing-kit';
import { Join } from '../composites/Join';
import { Mono } from '../composites/Mono';
import { BELIEFS, TEAM } from '../content';
import { day } from '../dates';
import { OPENS, WAVE, hasOpened, nextWave } from '../line';

function Team() {
  return (
    <>
      <Title as="h2" textSize="4" textWeight="semibold" mt="6" mb="4">
        Who’s building it
      </Title>
      <Columns isMultiline gap="3">
        {TEAM.map(({ name, role }) => (
          <Column key={name} sizeTablet="one-third">
            <Box p="4" fullHeight>
              <Flex alignItems="center" gap="3">
                <Avatar
                  name={name}
                  size="48x48"
                  color="primary"
                  aria-hidden="true"
                />
                <div className="tape-grow">
                  <Strong display="block">{name}</Strong>
                  <Span textColor="grey">{role}</Span>
                </div>
              </Flex>
            </Box>
          </Column>
        ))}
      </Columns>
    </>
  );
}

export function Why() {
  return (
    <Section className="tape-why">
      <Container>
        <Article
          align="start"
          size="medium"
          kicker={
            <Eyebrow icon="feather">
              <Mono>why</Mono>
            </Eyebrow>
          }
          title="Why we’re building Tapewright"
          titleId="why"
          byline={{ name: 'Odile Varga', line: 'Founder, 2 min read' }}
          footer={
            <>
              <Team />
              <Box p="5" mt="6">
                <Title as="h2" textSize="5" textWeight="semibold" mb="2">
                  Want in?
                </Title>
                <Paragraph mb="4">
                  Wave {WAVE.next}{' '}
                  {hasOpened(WAVE.next)
                    ? `is open. Join now for wave ${nextWave()}.`
                    : `opens ${day(OPENS)}. Join and we’ll write when it’s your turn.`}
                </Paragraph>
                <Join />
              </Box>
            </>
          }
        >
          <p>
            Every team we have worked on had the same Friday. The tests were
            green, the change was small, and an hour after the deploy a customer
            found the one request nobody thought to write a test for.
          </p>
          <p>
            Tests check what you imagined. Production sends what actually
            happens. The gap between the two is where the Friday lives.
          </p>
          <PullQuote>
            Your traffic already is the test suite. It just isn’t written down.
          </PullQuote>
          <p>
            Tapewright writes it down. It keeps a scrubbed sample of real
            requests, plays them against your branch before you merge, and shows
            you the handful of responses that changed, so you read a short diff
            instead of a long incident.
          </p>
          <h2>What we believe</h2>
          <ol>
            {BELIEFS.map(({ title, text }) => (
              <li key={title}>
                <strong>{title}</strong> {text}
              </li>
            ))}
          </ol>
        </Article>
      </Container>
    </Section>
  );
}
