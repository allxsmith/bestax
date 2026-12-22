import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Card,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  IconText,
  Link,
  ListItem,
  Paragraph,
  Section,
  SegmentedControl,
  Span,
  Strong,
  SubTitle,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PhoneFrame } from '../blocks/device-frame';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { RatingLine, ReviewSummary, Stars } from '../blocks/reviews';
import { Steps } from '../blocks/steps';
import { Details } from '../composites/Details';
import { DownloadBand } from '../composites/DownloadBand';
import { MoreLink } from '../composites/MoreLink';
import { PushCard } from '../composites/PushCard';
import { Stores } from '../composites/Stores';
import { ToolRow } from '../composites/ToolRow';
import {
  APP,
  DETAILS,
  FIGURES,
  PLANS,
  RATINGS,
  REVIEWS,
  SETUP,
  TOOLS,
} from '../content';
import { PlantScreen } from '../screens/Plant';
import { TodayScreen } from '../screens/Today';

const REVIEW_COUNT = RATINGS.reduce((sum, count) => sum + count, 0);

/** Where the drops fall in the hero's panel, from its left and its top. */
const DROPS = [
  { left: '8%', top: '10%' },
  { left: '86%', top: '7%' },
  { left: '92%', top: '46%' },
  { left: '6%', top: '64%' },
  { left: '50%', top: '4%' },
];

function Hero() {
  return (
    <Section>
      <Container>
        <Columns isDesktop isVCentered gapDesktop="8">
          <Column>
            <Link
              as={RouterLink}
              to="/whats-new"
              className="rain-news rain-tinted"
            >
              <SoftTag icon="wand-magic-sparkles" isRounded>
                New
              </SoftTag>
              <span>The light meter is here</span>
              <Icon name="arrow-right" size="small" textColor="grey" />
            </Link>
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              textWeight="bold"
              mt="5"
            >
              Your plants, watered on the right day.
            </Title>
            <SubTitle as="p" textSize="5" mt="4" mb="5">
              {APP.name} learns what each plant needs, checks the forecast, and
              taps you on the shoulder when it’s time. No guessing, no soggy
              roots.
            </SubTitle>
            <Stores />
            <Flex alignItems="center" flexWrap="wrap" gap="3" mt="5">
              <RatingLine
                value={APP.rating}
                count={REVIEW_COUNT}
                href="#reviews"
              />
              <IconText
                iconProps={{
                  name: 'circle-check',
                  textColor: 'primary',
                  colorShade: 'on-scheme',
                }}
              >
                Free for up to 10 plants
              </IconText>
            </Flex>
          </Column>
          <Column>
            <div className="rain-hero-art">
              {DROPS.map(place => (
                <span key={place.left} className="rain-drop" style={place}>
                  <Icon name="droplet" textColor="info" />
                </span>
              ))}
              <PhoneFrame
                className="rain-hero-back"
                label={TOOLS[1].screen}
                width={250}
              >
                <PlantScreen />
              </PhoneFrame>
              <PhoneFrame className="rain-hero-front" label={TOOLS[0].screen}>
                <TodayScreen />
              </PhoneFrame>
              <PushCard />
            </div>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

function Tour() {
  const [open, setOpen] = useState(TOOLS[0].key);
  const tool = TOOLS.find(one => one.key === open) ?? TOOLS[0];
  return (
    <Band aria-labelledby="tour">
      <SectionHead
        id="tour"
        icon="hand-holding-droplet"
        eyebrow="What it does"
        title="Everything a plant would ask for, if it could"
        text="Four tools in one small app, each made for the plant on your windowsill, not a greenhouse."
      />
      <Flex justifyContent="center" mb="6">
        <SegmentedControl
          aria-label="Tools"
          color="primary"
          value={open}
          onChange={next =>
            setOpen(TOOLS.find(one => one.key === next)?.key ?? open)
          }
        >
          {TOOLS.map(({ key, name, short, icon }) => (
            <SegmentedControl.Segment key={key} value={key}>
              <Icon name={icon} visibilityMobile="hidden" />
              <Span visibilityMobile="hidden">{name}</Span>
              <Span visibilityTablet="hidden">{short}</Span>
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </Flex>
      <ToolRow tool={tool} headingLevel="h3">
        <Paragraph mt="5">
          <MoreLink to="/features">See every feature</MoreLink>
        </Paragraph>
      </ToolRow>
    </Band>
  );
}

function Reviews() {
  return (
    <Band id="reviews" aria-labelledby="reviews-title">
      <SectionHead
        id="reviews-title"
        icon="heart"
        eyebrow="Reviews"
        title="Loved by people with leafy windowsills"
      />
      <Columns isDesktop>
        <Column sizeDesktop="4">
          <Box fullHeight>
            <ReviewSummary
              average={APP.rating}
              count={REVIEW_COUNT}
              spread={RATINGS}
            />
          </Box>
        </Column>
        {REVIEWS.map(({ title, text, who, where }) => (
          <Column key={who}>
            <Box fullHeight display="flex" flexDirection="column">
              <Stars value={5} size="small" />
              <Title as="h3" textSize="6" textWeight="semibold" mt="3" mb="2">
                {title}
              </Title>
              <Paragraph flexGrow="1">{text}</Paragraph>
              <Paragraph textSize="7" mt="4">
                <Strong display="block">{who}</Strong>
                <Span textColor="grey">{where}</Span>
              </Paragraph>
            </Box>
          </Column>
        ))}
      </Columns>
    </Band>
  );
}

function PlanTeaser() {
  const [free, plus] = PLANS;
  return (
    <Band tone="muted" aria-labelledby="plans">
      <SectionHead
        id="plans"
        icon="tag"
        eyebrow="Pricing"
        title="Free for your first ten plants"
        text="Plus adds the light meter, weather and widgets, for less than a small pot a month."
      />
      <Columns isCentered>
        {[free, plus].map(plan => (
          <Column key={plan.name} sizeTablet="half" sizeDesktop="4">
            <Card fullHeight className={plan.popular ? 'rain-picked' : ''}>
              <Card.Content>
                <Flex justifyContent="space-between" alignItems="center">
                  <Title as="h3" textSize="5" textWeight="semibold" mb="0">
                    {plan.name}
                  </Title>
                  {plan.popular && (
                    <SoftTag icon="star" isRounded>
                      Most loved
                    </SoftTag>
                  )}
                </Flex>
                <Paragraph mt="2">
                  <Strong textSize="2">{`$${plan.price}`}</Strong>{' '}
                  <Span textColor="grey">{plan.unit ?? '/ month'}</Span>
                </Paragraph>
                <UnorderedList mt="4">
                  {plan.features.slice(0, 3).map(feature => (
                    <ListItem key={feature} mb="2">
                      <IconText
                        iconProps={{
                          name: 'check',
                          textColor: 'primary',
                          colorShade: 'on-scheme',
                        }}
                      >
                        {feature}
                      </IconText>
                    </ListItem>
                  ))}
                </UnorderedList>
              </Card.Content>
            </Card>
          </Column>
        ))}
      </Columns>
      <Paragraph textAlign="centered">
        <MoreLink to="/pricing">Compare every plan</MoreLink>
      </Paragraph>
    </Band>
  );
}

export function Home() {
  return (
    <>
      <Hero />
      <Section
        bgColor="scheme-main-bis"
        aria-label={`${APP.name} in numbers`}
        py="6"
      >
        <Container>
          <Columns isMobile isMultiline className="rain-figures">
            {FIGURES.map(({ value, label }) => (
              <Column
                key={label}
                sizeMobile="half"
                sizeTablet="one-quarter"
                textAlign="centered"
              >
                <Title as="p" textSize="3" textWeight="bold" mb="1">
                  {value}
                </Title>
                <Paragraph>{label}</Paragraph>
              </Column>
            ))}
          </Columns>
        </Container>
      </Section>
      <Tour />
      <Section pt="0">
        <Container>
          <Details items={DETAILS} />
        </Container>
      </Section>
      <Band tone="muted" aria-labelledby="setup">
        <SectionHead
          id="setup"
          icon="stopwatch"
          eyebrow="Set up"
          title="Ready in five minutes"
          text={`Add what’s on your sills, and ${APP.name} takes it from there.`}
        />
        <Block mb="0">
          <Steps steps={SETUP} label={`Setting up ${APP.name}`} />
        </Block>
      </Band>
      <Reviews />
      <PlanTeaser />
      <DownloadBand />
    </>
  );
}
