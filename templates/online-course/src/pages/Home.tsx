import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  IconText,
  Link,
  Paragraph,
  Span,
  Strong,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from '../blocks/faq';
import { BackdropHero } from '../blocks/hero';
import { Band, Eyebrow, SectionHead } from '../blocks/marketing-kit';
import { PricingPlans } from '../blocks/pricing';
import { Testimonials } from '../blocks/testimonials';
import { NoonFigure } from '../composites/figures';
import { IconRow } from '../composites/IconRow';
import { Modules } from '../composites/Modules';
import {
  HOW,
  NOON,
  OUTCOMES,
  PLANS,
  QUESTIONS,
  QUOTES,
  SITE,
} from '../content';
import { inHours, LESSONS, PARTS, totalOf } from '../lessons';
import { Sextant } from '../scenes/sextant';
import { inWords, MARCH } from '../sun';

/** The course, sold: what it teaches, who teaches it and what it costs. */
export function Home() {
  return (
    <>
      <BackdropHero
        size="medium"
        backdrop={<Sextant palette={NOON} fit="cover" />}
        phoneArt={<Sextant palette={NOON} />}
      >
        <div className="noon-hero">
          <Eyebrow onPrimary icon="sun">
            An online course in celestial navigation
          </Eyebrow>
          <Title
            as="h1"
            textSize="1"
            textSizeMobile="2"
            textColor="white"
            mt="4"
          >
            Find your way by the sun
          </Title>
          <SubTitle as="p" textSize="5" textColor="white" mt="3">
            Learn to take a noon sight, work out your latitude with a pencil,
            and cross open water with no screen to ask. You don’t need a boat to
            start.
          </SubTitle>
          <Buttons mt="5">
            <Button as={RouterLink} to="/#price" color="white" size="medium">
              See the price
            </Button>
            <Button
              as={RouterLink}
              to="/lessons/why-the-sun-knows"
              color="white"
              isOutlined
              size="medium"
            >
              <Icon name="play" />
              <span>Try a free lesson</span>
            </Button>
          </Buttons>
          <Flex flexWrap="wrap" gap="3" mt="4">
            {[
              [
                'layer-group',
                `${PARTS.length} parts, ${LESSONS.length} lessons`,
              ],
              ['clock', inHours(totalOf(LESSONS))],
              ['infinity', 'Yours to keep'],
            ].map(([name, words]) => (
              <IconText key={name} iconProps={{ name }} textColor="white">
                {words}
              </IconText>
            ))}
          </Flex>
        </div>
      </BackdropHero>

      <Band aria-labelledby="how">
        <Columns isDesktop isVCentered gap="6">
          <Column sizeDesktop="5">
            <SectionHead
              id="how"
              align="left"
              icon="compass-drafting"
              eyebrow="How it works"
              title="One angle and a little math"
              text="At noon the sun stops climbing. Measure how high it stands and you have what you need."
            />
            <ol className="noon-plain">
              {HOW.map(({ title, text }, i) => (
                <li key={title}>
                  <Flex gap="3" mb="4">
                    <Span
                      className="noon-disc"
                      bgColor="primary"
                      textColor="white"
                      textWeight="bold"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </Span>
                    <div>
                      <Strong display="block">{title}</Strong>
                      <Paragraph>{text}</Paragraph>
                    </div>
                  </Flex>
                </li>
              ))}
            </ol>
          </Column>
          <Column>
            <figure>
              <Block radius="large" overflow="clipped" mb="3">
                <NoonFigure />
              </Block>
              <figcaption>
                <Paragraph textSize="7">
                  March 4, with the sun {inWords(MARCH.sun)} south of the
                  equator. You work this one yourself in part three.
                </Paragraph>
              </figcaption>
            </figure>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="outcomes">
        <SectionHead
          id="outcomes"
          icon="flag-checkered"
          eyebrow="By the end"
          title="What you’ll be able to do"
        />
        <Columns isDesktop>
          {OUTCOMES.map(one => (
            <Column key={one.title}>
              <IconRow {...one} />
            </Column>
          ))}
        </Columns>
      </Band>

      <Band aria-labelledby="parts">
        <Columns isDesktop gap="6">
          <Column sizeDesktop="5">
            <SectionHead
              id="parts"
              align="left"
              icon="list"
              eyebrow="Syllabus"
              title="From first angle to landfall"
              text="Each part ends with practice on real numbers, and the answers tell you which step went wrong."
            />
            <Button as={RouterLink} to="/syllabus">
              <span>See every lesson</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
          <Column>
            <Modules opened={[0]} headingLevel="h3" />
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="teacher">
        <Columns isVCentered gap="6">
          <Column isNarrow>
            <Span
              className="noon-portrait"
              bgColor="primary"
              textColor="white"
              textWeight="semibold"
              aria-hidden="true"
            >
              TV
            </Span>
          </Column>
          <Column>
            <SectionHead
              id="teacher"
              align="left"
              icon="user"
              eyebrow="Your teacher"
              title={SITE.teacher}
              text="“I learned this from a delivery skipper whose electronics had failed two days out. He wasn’t worried. I wanted to know why.”"
            />
            <Paragraph>
              Thea has sailed the Corvane Islands run nineteen times and taught
              navigation on board for twelve years. She still takes a noon sight
              every day she’s at sea.
            </Paragraph>
          </Column>
        </Columns>
      </Band>

      <Band aria-labelledby="students">
        <SectionHead
          id="students"
          icon="comment"
          eyebrow="Students"
          title="They found themselves on the chart"
        />
        <Testimonials quotes={QUOTES} />
      </Band>

      <Band tone="muted" id="price" aria-labelledby="price-head">
        <SectionHead
          id="price-head"
          icon="tag"
          eyebrow="Price"
          title="Pay once and keep it"
          text="Not for you? Tell us within 30 days and we’ll send all of it back."
        />
        <PricingPlans
          plans={PLANS}
          billing={false}
          unit="one payment"
          popularLabel="Most chosen"
          action={plan => {
            const { key, action } = PLANS.find(
              ({ name }) => name === plan.name
            )!;
            return (
              <Button
                as={RouterLink}
                to={`/enroll?plan=${key}`}
                color={plan.popular ? 'white' : 'primary'}
                isOutlined={!plan.popular}
                isFullwidth
                aria-label={`${action}: ${plan.name}`}
              >
                {action}
              </Button>
            );
          }}
        />
      </Band>

      <Band id="questions" aria-labelledby="questions-head">
        <Faq
          questions={QUESTIONS}
          head={
            <SectionHead
              id="questions-head"
              align="left"
              icon="circle-question"
              eyebrow="Questions"
              title="Before you enroll"
            />
          }
          aside={
            <AskUs icon="envelope" title="Anything else?" email={SITE.email}>
              Write to Thea. She answers most days, from land or sea.
            </AskUs>
          }
        />
        <Paragraph mt="5">
          Buying it for somebody?{' '}
          <Link as={RouterLink} to="/enroll?gift=1">
            Give it as a gift
          </Link>
          .
        </Paragraph>
      </Band>
    </>
  );
}
