import type { ReactNode } from 'react';
import {
  Column,
  Columns,
  IconText,
  ListItem,
  SubTitle,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Band, Eyebrow, SectionHead } from '../blocks/marketing-kit';
import { FeatureGrid } from '../blocks/feature-grid';
import { EmailCta } from '../composites/EmailCta';
import {
  LiveVisitors,
  PrivacyTable,
  TrialFunnel,
} from '../composites/FeatureVisuals';
import { NightHero } from '../composites/NightHero';
import { PageIntro } from '../composites/PageIntro';
import { MORE_FEATURES } from '../content';

const DEEP: {
  icon: string;
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
  visual: ReactNode;
}[] = [
  {
    icon: 'bolt',
    eyebrow: 'Live',
    title: 'Watch your launch land as it happens',
    text: 'The dashboard updates every few seconds, so you see the visitors a newsletter or a post brings while they are still on the site.',
    points: [
      'Visitors on the site now, by page',
      'Sources and campaigns as they arrive',
      'Alerts when traffic jumps or drops',
    ],
    visual: <LiveVisitors />,
  },
  {
    icon: 'filter',
    eyebrow: 'Goals and funnels',
    title: 'Find the step where people give up',
    text: 'Mark the pages and clicks that matter, string them into a funnel, and see how many people make it from one step to the next.',
    points: [
      'Goals from pageviews or custom events',
      'Funnels of up to eight steps',
      'Revenue on any goal',
    ],
    visual: <TrialFunnel />,
  },
  {
    icon: 'user-shield',
    eyebrow: 'Privacy',
    title: 'Count visits, not visitors',
    text: 'Stargauge never sets a cookie and never stores an IP address. Each day starts fresh, so nobody can be followed from one visit to the next.',
    points: [
      'No cookies or local storage',
      'No personal data, ever',
      'Hosted in the EU',
    ],
    visual: <PrivacyTable />,
  },
];

export function Features() {
  return (
    <>
      <NightHero>
        <PageIntro
          icon="wand-magic-sparkles"
          eyebrow="Features"
          title="Everything a small team needs to read its site"
          text="A live dashboard, goals and funnels, reports that come to you, and none of the tracking your visitors hate."
        />
      </NightHero>
      <Band>
        {DEEP.map(row => (
          <Columns key={row.title} isDesktop isVCentered gap="6" mb="6">
            <Column>
              <Eyebrow icon={row.icon}>{row.eyebrow}</Eyebrow>
              <Title as="h2" textSize="3" textWeight="bold" mt="3">
                {row.title}
              </Title>
              <SubTitle as="p" textSize="5" mt="3">
                {row.text}
              </SubTitle>
              <UnorderedList>
                {row.points.map(point => (
                  <ListItem key={point} mb="2">
                    <IconText
                      iconProps={{
                        name: 'check',
                        textColor: 'primary',
                        colorShade: 'on-scheme',
                      }}
                      display="inline-flex"
                      flexWrap="nowrap"
                    >
                      {point}
                    </IconText>
                  </ListItem>
                ))}
              </UnorderedList>
            </Column>
            <Column>{row.visual}</Column>
          </Columns>
        ))}
      </Band>
      <Band tone="muted" aria-labelledby="more-title">
        <SectionHead
          id="more-title"
          icon="plus"
          eyebrow="And more"
          title="And plenty more"
          text="The pricing page says which plan has which."
        />
        <FeatureGrid features={MORE_FEATURES} />
      </Band>
      <EmailCta />
    </>
  );
}
