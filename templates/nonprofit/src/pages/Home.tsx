import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Avatars,
  Block,
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Link,
  Paragraph,
  Section,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { SplitHero } from '../blocks/hero';
import { LogoRow } from '../blocks/logo-row';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { StatsBand } from '../blocks/stats-band';
import {
  GiftCards,
  GiftPath,
  ProgramCards,
  StoryCards,
} from '../composites/Cards';
import { GiveBox } from '../composites/GiveBox';
import { GroveArt } from '../composites/GroveArt';
import { RootLetter } from '../composites/RootLetter';
import { VolunteerDays } from '../composites/VolunteerDays';
import { FIGURES, PARTNERS, STORIES } from '../content';
import { campaignEnd } from '../days';
import { giveLink } from '../giving';

export function Home() {
  return (
    <>
      <Block
        className="grove-band"
        bgColor="success"
        backgroundColorShade="soft"
        mb="0"
      >
        <SplitHero
          className="grove-hero"
          eyebrow={
            <Tag color="white" isRounded>
              <Icon name="seedling" size="small" />
              <span>
                Spring planting: 2,500 trees by{' '}
                {campaignEnd().toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </Tag>
          }
          title="Neighbors planting a greener valley."
          text="Rootward plants free street trees, brings the banks of Linnet Creek back to life and gives every school a grove. Neighbors do the digging. Your gift buys the trees."
          actions={
            <>
              <Button
                as={RouterLink}
                to="/donate"
                color="primary"
                size="medium"
              >
                <Icon name="heart" />
                <span>Donate</span>
              </Button>
              <Button as={RouterLink} to="/volunteer" size="medium">
                <Icon name="hand-holding-heart" />
                <span>Volunteer</span>
              </Button>
            </>
          }
          footnote={
            <Flex alignItems="center" flexWrap="wrap" gap="1">
              <Avatars aria-hidden="true">
                {STORIES.map(({ name }) => (
                  <Avatar key={name} name={name} size={32} color="primary" />
                ))}
              </Avatars>
              <span>
                <Strong>3,900 neighbors</Strong> volunteered this year
              </span>
            </Flex>
          }
          art={<GroveArt />}
        />
      </Block>
      <Section className="grove-lift" py="0">
        <Container>
          <GiveBox />
        </Container>
      </Section>
      <Block pt="6" mb="0">
        <StatsBand figures={FIGURES} label="Rootward in numbers" />
      </Block>

      <Band aria-labelledby="work-title">
        <SectionHead
          id="work-title"
          icon="seedling"
          eyebrow="Our work"
          title="Four ways we green the valley"
        />
        <ProgramCards />
      </Band>

      <Band tone="muted" aria-labelledby="gift-title">
        <SectionHead
          id="gift-title"
          icon="heart"
          eyebrow="Your gift"
          title="What your gift does"
          text="Every tree is native, grown at Linnet Valley Nursery, and watered for its first three summers."
        />
        <GiftCards />
        <Paragraph textAlign="centered" mt="5">
          Or{' '}
          <Link
            as={RouterLink}
            to={giveLink('month')}
            textColor="primary"
            colorShade="on-scheme"
            textWeight="semibold"
          >
            give monthly, from $10
          </Link>
          : the steadiest way to keep trees watered.
        </Paragraph>
      </Band>

      <Band aria-labelledby="path-title">
        <SectionHead
          id="path-title"
          icon="route"
          eyebrow="How it works"
          title="From your gift to a shady street"
        />
        <GiftPath />
      </Band>

      <Band tone="muted" aria-labelledby="stories-title">
        <SectionHead
          id="stories-title"
          icon="comment"
          eyebrow="Stories"
          title="Neighbors, in their own words"
        />
        <StoryCards />
      </Band>

      <Band aria-labelledby="days-title">
        <Columns isVCentered mb="4">
          <Column>
            <SectionHead
              id="days-title"
              icon="calendar"
              eyebrow="Volunteer"
              title="Come plant with us"
              text="Gloves, tools and lunch are on us. Bring a friend."
              align="left"
            />
          </Column>
          <Column isNarrow>
            <Button as={RouterLink} to="/volunteer">
              <span>Every volunteer day</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
        </Columns>
        <VolunteerDays limit={3} level="h3" />
      </Band>

      <LogoRow
        caption="Local businesses who give trees, tools and Saturday mornings"
        logos={PARTNERS}
      />

      <Band aria-labelledby="letter-title">
        <RootLetter />
      </Band>
    </>
  );
}
