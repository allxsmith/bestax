import { useState } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Avatars,
  Block,
  Box,
  Button,
  Buttons,
  Card,
  Carousel,
  CarouselItem,
  Column,
  Columns,
  Container,
  Delete,
  Flex,
  HoverCard,
  Icon,
  IconText,
  Level,
  Link as TextLink,
  Media,
  Notification,
  Paragraph,
  Rate,
  Reveal,
  Section,
  Span,
  Stat,
  Stats,
  Strong,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, SectionHead, SoftTag } from '../../blocks/marketing-kit';
import { FeatureGrid } from '../../blocks/feature-grid';
import { Lake } from '../../composites/Lake.tsx';
import { ThinkingMark } from '../../composites/ThinkingMark.tsx';
import { ThinkingSection } from '../../composites/ThinkingSection.tsx';
import { CheckList } from '../../composites/site/CheckList.tsx';
import { ModelCards } from '../../composites/site/ModelCards.tsx';
import { ProductShot } from '../../composites/site/ProductShot.tsx';
import { PromptBox } from '../../composites/site/PromptBox.tsx';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import { MODELS } from '../../chat/seed.ts';
import {
  FEATURES,
  FIGURES,
  QUOTES,
  SIGN_UP,
  THINKING_POINTS,
  THINKING_TEXT,
} from '../../site/content.ts';

const HEADWATER = MODELS[MODELS.length - 1];

/** The news on show, and where the browser keeps the last one closed. */
const NEWS = 'headwater';
const NEWS_KEY = 'skimstone-news-closed';

/** Whether this news was closed, on this visit or an earlier one. */
function wasClosed() {
  try {
    return localStorage.getItem(NEWS_KEY) === NEWS;
  } catch {
    // The browser keeps nothing, so the news shows.
    return false;
  }
}

/** The news above the hero, which stays closed once a visitor closes it. */
function Announcement() {
  const [shown, setShown] = useState(() => !wasClosed());
  const keepFocus = useKeepFocus();
  if (!shown) return null;
  const close = () => {
    try {
      localStorage.setItem(NEWS_KEY, NEWS);
    } catch {
      // Closed until the page is loaded again.
    }
    setShown(false);
    keepFocus('#home-title');
  };
  return (
    <Notification color="primary" isLight radius="radiusless" mb="0" py="3">
      <Delete ariaLabel="Close this news" onClick={close} />
      <Container textAlign="centered">
        <Icon name="mountain-sun" />{' '}
        <Span>
          New:{' '}
          <HoverCard
            trigger={
              <TextLink as={Link} to="/features#models">
                Headwater
              </TextLink>
            }
          >
            <Media>
              <Media.Left>
                <Avatar
                  icon={<Icon name={HEADWATER.icon} />}
                  alt=""
                  size="48x48"
                  color="primary"
                />
              </Media.Left>
              <Media.Content>
                <Title as="p" size="6">
                  {HEADWATER.name}
                </Title>
                <SubTitle as="p" size="6">
                  {HEADWATER.line}. On Plus and up.
                </SubTitle>
              </Media.Content>
            </Media>
          </HoverCard>{' '}
          thinks longest on hard problems
        </Span>
      </Container>
    </Notification>
  );
}

/** One person's words, with their stars. */
function QuoteCard({ quote }: { quote: (typeof QUOTES)[number] }) {
  return (
    <Card fullHeight mx="2" mb="2">
      <Card.Content>
        <Level isMobile mb="4">
          <Level.Left>
            <Rate
              value={quote.stars}
              disabled
              size="small"
              labels={{ group: `${quote.stars} of 5 stars` }}
            />
          </Level.Left>
          <Level.Right>
            <Icon
              name="quote-right"
              textColor="primary"
              colorShade="soft"
              size="large"
              textSize="3"
            />
          </Level.Right>
        </Level>
        <Block>
          <blockquote>“{quote.quote}”</blockquote>
        </Block>
        <Media display="flex" alignItems="center">
          <Media.Left>
            <Avatar name={quote.name} size="48x48" color="primary" />
          </Media.Left>
          <Media.Content>
            <Strong display="block">{quote.name}</Strong>
            <Span textColor="grey" textSize="7">
              {quote.role}
            </Span>
          </Media.Content>
        </Media>
      </Card.Content>
    </Card>
  );
}

export function Home() {
  return (
    <>
      <Announcement />

      <Section bgColor="primary" backgroundColorShade="soft" pb="0">
        <Container textAlign="centered">
          <Title
            as="h1"
            id="home-title"
            tabIndex={-1}
            textSize="1"
            textWeight="bold"
            mb="5"
          >
            Think it through
            <br />
            with Skimstone
          </Title>
          <SubTitle
            as="p"
            textSize="5"
            mx="auto"
            mb="5"
            style={{ maxWidth: '36rem' }}
          >
            An assistant for writing, research, numbers and code. It shows its
            thinking, works with your files, and remembers only what you let it.
          </SubTitle>
          <Block mx="auto" style={{ maxWidth: '40rem' }}>
            <PromptBox />
            <Flex
              justifyContent="center"
              alignItems="center"
              gap="3"
              flexWrap="wrap"
            >
              <Avatars size="32x32" max={4} spaced spacing="sm">
                {QUOTES.map(quote => (
                  <Avatar key={quote.name} name={quote.name} color="primary" />
                ))}
              </Avatars>
              <IconText
                iconProps={{ name: 'circle-check', textColor: 'success' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                <Span textSize="7">Free to start. No card needed.</Span>
              </IconText>
            </Flex>
          </Block>
        </Container>
        <Container mt="6" style={{ maxWidth: '64rem' }}>
          <Reveal animation="fade-up">
            <ProductShot />
          </Reveal>
        </Container>
      </Section>

      <Band aria-labelledby="figures-title">
        <Title as="h2" id="figures-title" visibility="sr-only">
          Skimstone in numbers
        </Title>
        <Stats>
          {FIGURES.map(figure => (
            <Stat
              key={figure.label}
              label={figure.label}
              value={figure.value}
              format={figure.format}
              locale="en-US"
              description={figure.description}
            />
          ))}
        </Stats>
      </Band>

      <Band tone="muted" aria-labelledby="does-title">
        <SectionHead
          id="does-title"
          icon="wand-magic-sparkles"
          eyebrow="What it does"
          title="One assistant for the whole day"
          text="From a two-line email to a forty-page report, with every step out in the open."
        />
        <Reveal animation="fade-up">
          <FeatureGrid features={FEATURES} />
        </Reveal>
      </Band>

      <Band aria-labelledby="thinking-title">
        <Columns isVCentered gap="6">
          <Column>
            <SoftTag icon="brain" isRounded>
              Thinking, out loud
            </SoftTag>
            <Title as="h2" id="thinking-title" textSize="3" mt="3">
              See how it got there
            </Title>
            <Paragraph textSize="5" mb="5">
              While Skimstone thinks, the pebble skims and the thinking streams
              in above the answer. When the answer starts it folds away, one
              click from coming back.
            </Paragraph>
            <CheckList points={THINKING_POINTS} />
          </Column>
          <Column>
            <Box>
              <ThinkingSection
                keepOpen
                part={{
                  id: 'home-thinking',
                  type: 'reasoning',
                  text: THINKING_TEXT,
                  state: 'done',
                  startedAt: 0,
                  endedAt: 6000,
                }}
              />
              <Box
                hasShadow={false}
                bgColor="scheme-main-bis"
                display="flex"
                alignItems="center"
                gap="3"
                p="3"
                mb="0"
              >
                <ThinkingMark size={22} isThinking />
                <Span textSize="7" textColor="grey">
                  The mark skims while it thinks, and rests once it answers.
                </Span>
              </Box>
            </Box>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="models-title">
        <SectionHead
          id="models-title"
          icon="layer-group"
          eyebrow="Models"
          title="Pick how hard it thinks"
          text="Three models of our own. Switch between them in any chat."
        />
        <ModelCards />
        <Block textAlign="centered" mt="5">
          <Button as={Link} to="/features#models">
            <span>Compare the models</span>
            <Icon name="arrow-right" />
          </Button>
        </Block>
      </Band>

      <Band aria-labelledby="people-title">
        <SectionHead
          id="people-title"
          icon="heart"
          eyebrow="People"
          title="Used for the work nobody sees"
        />
        {/* The arrows would sit over the words, and the dots do their job. */}
        <Carousel
          ariaLabel="What people say"
          arrow={false}
          itemsToShow={1}
          itemsToShowTablet={2}
          itemsToShowDesktop={3}
          indicatorStyle="dots"
        >
          {QUOTES.map(quote => (
            <CarouselItem key={quote.name}>
              <QuoteCard quote={quote} />
            </CarouselItem>
          ))}
        </Carousel>
      </Band>

      <Section aria-labelledby="start-title">
        <Container>
          {/* The lake's own sky is the band's color, so the two meet with no seam. */}
          <Box
            p="0"
            mb="0"
            overflow="hidden"
            bgColor="primary"
            backgroundColorShade="15"
            textColor="white"
          >
            <Columns gap="0" isVCentered mb="0">
              <Column p="6">
                <Title as="h2" id="start-title" textSize="3" textColor="white">
                  Start with a question
                </Title>
                <Paragraph textSize="5" mb="5">
                  Free gives you Ripple and Current every day. Upgrade when you
                  want Headwater, more files and projects.
                </Paragraph>
                <Buttons>
                  <Button as={Link} to={SIGN_UP} color="white">
                    <Icon name="arrow-right" />
                    <span>Try Skimstone free</span>
                  </Button>
                  <Button as={Link} to="/pricing" color="white" isOutlined>
                    See plans
                  </Button>
                </Buttons>
              </Column>
              <Column
                p="0"
                style={{ alignSelf: 'stretch', minHeight: '14rem' }}
              >
                <Lake
                  fit="cover"
                  style={{ height: '100%', display: 'block' }}
                />
              </Column>
            </Columns>
          </Box>
        </Container>
      </Section>
    </>
  );
}
