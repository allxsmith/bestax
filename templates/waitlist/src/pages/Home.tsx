import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Avatars,
  Block,
  Box,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Link,
  Paragraph,
  Section,
  Strong,
  SubTitle,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { releaseId } from '../blocks/changelog';
import { Faq } from '../blocks/faq';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { Steps } from '../blocks/steps';
import { BetaTag } from '../composites/BetaTag';
import { Join } from '../composites/Join';
import { Mono } from '../composites/Mono';
import { ReplayOutput } from '../composites/ReplayOutput';
import { WaveCard } from '../composites/WaveCard';
import { COMMANDS, PEOPLE, PROMISES, QUESTIONS, RELEASES } from '../content';
import { day } from '../dates';
import { MOST_FRIENDS, OPENS, WAVE, inLine } from '../line';
import { TapeDeck } from '../scenes/tape-deck';

const count = (value: number) => value.toLocaleString('en-US');

function Hero({ isOpen, onOpen }: { isOpen: boolean; onOpen: () => void }) {
  return (
    <Section id="join">
      <Container>
        <Columns isDesktop isVCentered gapDesktop="8">
          <Column sizeDesktop="7">
            <BetaTag isOpen={isOpen} />
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              textWeight="bold"
              mt="4"
            >
              Replay real traffic before you merge.
            </Title>
            <SubTitle as="p" textSize="5" mt="4" mb="5">
              Tapewright records the requests your service really gets, plays
              them against your branch, and shows every response that changed.
              No fixtures to write, no staging to babysit.
            </SubTitle>
            <Join />
            <Flex alignItems="center" flexWrap="wrap" gap="3" mt="5">
              <Avatars aria-hidden="true" spacing={6}>
                {PEOPLE.map(({ name, color }) => (
                  <Avatar key={name} name={name} color={color} size="32x32" />
                ))}
              </Avatars>
              <Paragraph>
                <Strong>{count(inLine())} developers</Strong> in line. Invites
                go out in waves, oldest first.
              </Paragraph>
            </Flex>
          </Column>
          <Column>
            <WaveCard isOpen={isOpen} onOpen={onOpen} />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

/** What a replay prints, over the tape deck it's named for. */
function Stage() {
  return (
    <Section
      pt="0"
      className="tape-replay"
      aria-label="A replay in the terminal"
    >
      <Container>
        <div className="tape-stage">
          <ReplayOutput />
          <div className="tape-stage-art">
            <TapeDeck fit="cover" />
          </div>
        </div>
      </Container>
    </Section>
  );
}

function Promises() {
  return (
    <Section bgColor="scheme-main-bis" aria-label="What it promises">
      <Container>
        <Columns isMultiline>
          {PROMISES.map(({ icon, title, text }) => (
            <Column key={title} sizeTablet="half" sizeDesktop="one-quarter">
              <Flex alignItems="flex-start" gap="1" mb="2">
                <Icon name={icon} textColor="primary" colorShade="on-scheme" />
                <Title as="h3" textSize="6" textWeight="semibold" mb="0">
                  {title}
                </Title>
              </Flex>
              <Paragraph>{text}</Paragraph>
            </Column>
          ))}
        </Columns>
      </Container>
    </Section>
  );
}

function LogTeaser() {
  return (
    <Band aria-labelledby="log">
      <Columns isDesktop gapDesktop="8">
        <Column sizeDesktop="5">
          <SectionHead
            id="log"
            align="left"
            icon="hammer"
            eyebrow={<Mono>build log</Mono>}
            title="Built in the open, every Friday"
            text="A short note on what changed in the beta each week, what broke, and what we learned."
          />
          <Link as={RouterLink} to="/build-log" textWeight="semibold">
            Read the build log <Icon name="arrow-right" size="small" />
          </Link>
        </Column>
        <Column>
          <Timeline color="link">
            {RELEASES.map(({ version, date, title, text }) => (
              <Timeline.Item
                key={version}
                title={
                  <Link
                    as={RouterLink}
                    to={`/build-log#${releaseId(version)}`}
                    textColor="inherit"
                  >
                    {title}
                  </Link>
                }
                time={`${version}, ${day(new Date(date))}`}
                dateTime={date}
              >
                {text}
              </Timeline.Item>
            ))}
          </Timeline>
        </Column>
      </Columns>
    </Band>
  );
}

function Closing({ isOpen }: { isOpen: boolean }) {
  const wave = WAVE.next + (isOpen ? 1 : 0);
  return (
    <Section>
      <Container>
        <Box p="6" textAlign="centered" className="tape-grid">
          <Columns isCentered>
            <Column sizeTablet="10" sizeDesktop="7">
              <Title as="h2" textSize="2" textSizeMobile="3" textWeight="bold">
                Get in before wave {wave}
              </Title>
              <SubTitle as="p" textSize="5" mt="3" mb="5">
                Join now and you’re #{count(inLine() + 1)}. Bring {MOST_FRIENDS}{' '}
                friends and you’re in the next wave.
              </SubTitle>
              <Join isCentered />
            </Column>
          </Columns>
        </Box>
      </Container>
    </Section>
  );
}

export function Home() {
  const [isOpen, setIsOpen] = useState(() => Date.now() >= OPENS.getTime());
  return (
    <>
      <Hero isOpen={isOpen} onOpen={() => setIsOpen(true)} />
      <Stage />
      <Band aria-labelledby="how">
        <SectionHead
          id="how"
          icon="terminal"
          eyebrow={<Mono>how it works</Mono>}
          title="Three commands. No new test suite."
          text="Your traffic already is the test. Tapewright keeps it, plays it back, and tells you what moved."
        />
        <Block mb="0">
          <Steps steps={COMMANDS} label="How it works" />
        </Block>
      </Band>
      <Promises />
      <LogTeaser />
      <Band tone="muted" aria-labelledby="faq">
        <SectionHead
          id="faq"
          icon="circle-question"
          eyebrow={<Mono>faq</Mono>}
          title="Questions, before you join"
        />
        <Columns isCentered>
          <Column sizeDesktop="8">
            <Faq questions={QUESTIONS} />
          </Column>
        </Columns>
      </Band>
      <Closing isOpen={isOpen} />
    </>
  );
}
