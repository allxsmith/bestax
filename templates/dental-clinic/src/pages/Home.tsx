import { Link } from 'react-router';
import {
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  IconText,
  Section,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { DentalOffice } from '../scenes/dental-office';
import { useColorMode } from '../blocks/color-scheme';
import { SplitHero } from '../blocks/hero';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { FeatureGrid } from '../blocks/feature-grid';
import { StatsBand } from '../blocks/stats-band';
import { Testimonials } from '../blocks/testimonials';
import { AskUs, Faq } from '../blocks/faq';
import { FindingUs } from '../composites/FindingUs';
import { HoursCard } from '../composites/HoursCard';
import { NextVisit } from '../composites/NextVisit';
import { OfferCta } from '../composites/OfferCta';
import { TeamGrid } from '../composites/TeamGrid';
import {
  FIGURES,
  PRACTICE,
  QUESTIONS,
  QUOTES,
  SERVICE_FEATURES,
} from '../content';

const TRUST: [icon: string, label: string][] = [
  ['shield-heart', 'Most insurance plans accepted'],
  ['moon', 'Evening and Saturday visits'],
  ['truck-medical', 'Same-day emergency care'],
];

/** Five stars, a picture of the practice's rating. */
function Rating() {
  return (
    <Flex display="inline-flex" gap="0.5">
      <Span
        role="img"
        aria-label="Rated 4.9 out of 5"
        textColor="warning"
        flexShrink="0"
      >
        {[1, 2, 3, 4, 5].map(star => (
          <Icon key={star} name="star" />
        ))}
      </Span>
      <span>
        <Strong>4.9</Strong> from 1,240 patient reviews
      </span>
    </Flex>
  );
}

export function Home() {
  const { scheme } = useColorMode();
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag color="success" icon="user-plus" isRounded>
            Welcoming new patients
          </SoftTag>
        }
        title="Gentle dental care for the whole family."
        text="Checkups, cleanings and lasting smiles from a friendly team in Millbrook. Evening and Saturday visits, and we take most insurance."
        actions={
          <>
            <Button as={Link} to="/book" color="primary" size="medium">
              <Icon name="calendar-check" />
              <span>Book a visit</span>
            </Button>
            <Button as="a" href={PRACTICE.phoneHref} size="medium">
              <Icon name="phone" />
              <span>Call us</span>
            </Button>
          </>
        }
        footnote={<Rating />}
        art={
          <>
            <Box p="0" overflow="clipped" mb="0">
              <DentalOffice palette={scheme === 'dark' ? 'dusk' : 'day'} />
            </Box>
            <NextVisit />
          </>
        }
      />

      <Section
        bgColor="scheme-main-bis"
        py="5"
        aria-label="Why patients choose us"
      >
        <Container>
          <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={3}>
            {TRUST.map(([icon, label]) => (
              <Cell key={label} textAlign="centered">
                <IconText
                  iconProps={{
                    name: icon,
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                  }}
                  display="inline-flex"
                  flexWrap="nowrap"
                  textWeight="semibold"
                >
                  {label}
                </IconText>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>

      <Band aria-labelledby="services-title">
        <SectionHead
          id="services-title"
          icon="tooth"
          eyebrow="Services"
          title="Everything your smile needs, under one roof"
          text="From a child's first checkup to a new implant, we plan each visit around you."
        />
        <FeatureGrid
          features={SERVICE_FEATURES(service => (
            <>
              <SoftTag>{service.price}</SoftTag>
              <Link to="/services">
                <IconText>
                  <span>Learn more</span>
                  <Icon name="arrow-right" />
                </IconText>
              </Link>
            </>
          ))}
        />
        <Box
          shadow="shadowless"
          bgColor="inherit"
          textAlign="centered"
          mt="5"
          mb="0"
        >
          <Button as={Link} to="/services" color="ghost">
            <span>See every service and price</span>
            <Icon name="arrow-right" />
          </Button>
        </Box>
      </Band>

      <StatsBand figures={FIGURES} tone="soft" label="Copperleaf in numbers" />

      <Band id="team" aria-labelledby="team-title">
        <SectionHead
          id="team-title"
          icon="user-doctor"
          eyebrow="Our team"
          title="Meet your dentists"
          text="Three dentists, four hygienists and a front desk who remember your name."
        />
        <TeamGrid />
      </Band>

      <Band tone="muted" aria-labelledby="quotes-title">
        <SectionHead
          id="quotes-title"
          icon="heart"
          eyebrow="Kind words"
          title="What our patients say"
          text="Rated 4.9 out of 5 by 1,240 patients in Millbrook and around."
        />
        <Testimonials quotes={QUOTES} />
      </Band>

      <OfferCta />

      <Band id="visit" aria-labelledby="visit-title">
        <SectionHead
          id="visit-title"
          icon="location-dot"
          eyebrow="Visit us"
          title="Easy to find, easy to park"
          align="left"
        />
        <Columns isDesktop>
          <Column>
            <HoursCard />
          </Column>
          <Column>
            <FindingUs />
          </Column>
        </Columns>
      </Band>

      <Band id="faq" tone="muted" aria-labelledby="faq-title">
        <Faq
          questions={QUESTIONS}
          head={
            <SectionHead
              id="faq-title"
              icon="circle-question"
              eyebrow="FAQ"
              title="Good to know before you come"
              align="left"
            />
          }
          aside={
            <AskUs icon="headset" title="Anything else?">
              <p>Call the front desk. A real person answers.</p>
              <Button
                as="a"
                href={PRACTICE.phoneHref}
                color="ghost"
                px="0"
                mt="1"
              >
                <Icon name="phone" />
                <span>{PRACTICE.phone}</span>
              </Button>
            </AskUs>
          }
        />
      </Band>
    </>
  );
}
