import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Icon,
  IconText,
  Paragraph,
  Span,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { FeatureGrid } from '../blocks/feature-grid';
import { LogoRow } from '../blocks/logo-row';
import { StatsBand } from '../blocks/stats-band';
import { Testimonials } from '../blocks/testimonials';
import { PricingPlans } from '../blocks/pricing';
import { AskUs, Faq } from '../blocks/faq';
import { EmailCta } from '../composites/EmailCta';
import { NightHero } from '../composites/NightHero';
import { ProductPreview } from '../composites/ProductPreview';
import {
  FEATURES,
  FIGURES,
  LOGOS,
  PLANS,
  PRODUCT,
  QUESTIONS,
  QUOTES,
} from '../content';
import { TrialButton, useTrial } from '../composites/Trial';

export function Home() {
  const { openTrial } = useTrial();
  return (
    <>
      <NightHero size="medium">
        <Columns mb="0">
          <Column sizeTablet="8" sizeDesktop="6">
            <Link to="/features">
              <IconText textColor="white">
                <Tag isRounded color="primary" mr="2">
                  <Icon name="star" size="small" />
                  <span>New</span>
                </Tag>
                {/* The arrow and the last word in one unit, so the arrow
                    never wraps away from it. */}
                <span>
                  Funnels and goals are{' '}
                  <Span display="inline-flex" alignItems="center" gap="0.5">
                    here
                    <Icon name="arrow-right" />
                  </Span>
                </span>
              </IconText>
            </Link>
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              textWeight="bold"
              textColor="white"
              mt="4"
            >
              Know what works on your site, without tracking anyone.
            </Title>
            <SubTitle
              as="p"
              textSize="5"
              textColor="primary"
              colorShade="90"
              mt="3"
            >
              Stargauge is simple, cookie-free website analytics. One small
              script, one clear dashboard, and numbers your whole team can read
              at a glance.
            </SubTitle>
            <Buttons mt="5">
              <TrialButton size="medium" color="white" />
              <Button
                as={Link}
                to="/features"
                size="medium"
                color="white"
                isOutlined
              >
                <Icon name="circle-play" />
                <span>See what it does</span>
              </Button>
            </Buttons>
            <Paragraph textColor="primary" colorShade="90">
              <Icon name="circle-check" /> 30 days free, no card needed
            </Paragraph>
          </Column>
        </Columns>
      </NightHero>

      <Band tone="muted" aria-labelledby="preview-title">
        <SectionHead
          id="preview-title"
          icon="desktop"
          eyebrow="The dashboard"
          title="Your whole site on one screen"
          text="Visitors, pages, sources and goals, live, with nothing to set up first."
        />
        <ProductPreview />
      </Band>

      <LogoRow
        caption="Counted on by more than 9,000 teams, from one-person shops to public services"
        logos={LOGOS}
      />

      <Band id="features" aria-labelledby="features-title">
        <SectionHead
          id="features-title"
          icon="wand-magic-sparkles"
          eyebrow="Features"
          title="Everything you need, nothing you don't"
          text="The numbers that matter, on one page, without a course in analytics to read them."
        />
        <FeatureGrid features={FEATURES} />
        <Buttons isCentered mt="5">
          <Button as={Link} to="/features" color="ghost">
            <span>See every feature</span>
            <Icon name="arrow-right" />
          </Button>
        </Buttons>
      </Band>

      <StatsBand
        figures={FIGURES}
        tone="primary"
        label="Stargauge in numbers"
      />

      <Band id="customers" aria-labelledby="customers-title">
        <SectionHead
          id="customers-title"
          icon="heart"
          eyebrow="Customers"
          title="Teams who count on Stargauge"
          text="From a bookshop to a public library, people who read their numbers every Monday."
        />
        <Testimonials quotes={QUOTES} />
      </Band>

      <Band id="pricing" tone="muted" aria-labelledby="pricing-title">
        <SectionHead
          id="pricing-title"
          icon="tags"
          eyebrow="Pricing"
          title="Simple pricing that grows with you"
          text="Prices for up to 10k pageviews a month. Every plan starts with 30 days free, and you can change or cancel whenever you like."
        />
        <PricingPlans
          plans={PLANS}
          action={plan => (
            <Button
              color={plan.popular ? 'white' : 'primary'}
              isOutlined={!plan.popular}
              isFullwidth
              onClick={() => openTrial()}
            >
              <Icon name="rocket" />
              <span>Start free trial</span>
            </Button>
          )}
        />
        <Paragraph textAlign="centered" mt="5">
          More traffic than that?{' '}
          <Link to="/pricing">
            <IconText>
              <span>See the price for yours</span>
              <Icon name="arrow-right" />
            </IconText>
          </Link>
        </Paragraph>
      </Band>

      <Band id="faq" aria-labelledby="faq-title">
        <Faq
          questions={QUESTIONS}
          head={
            <SectionHead
              id="faq-title"
              icon="circle-question"
              eyebrow="FAQ"
              title="Questions, answered"
              align="left"
            />
          }
          aside={
            <AskUs icon="envelope" title="Still curious?" email={PRODUCT.email}>
              <Paragraph>A person answers within a day.</Paragraph>
            </AskUs>
          }
        />
      </Band>

      <EmailCta />
    </>
  );
}
