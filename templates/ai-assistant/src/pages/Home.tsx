import { Link } from 'react-router';
import { Button, Icon, Paragraph } from '@allxsmith/bestax-bulma';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { SplitHero } from '../blocks/hero';
import { ChatDemo } from '../blocks/chat-demo';
import { LogoRow } from '../blocks/logo-row';
import { FeatureGrid } from '../blocks/feature-grid';
import { Steps } from '../blocks/steps';
import { StatsBand } from '../blocks/stats-band';
import { Testimonials } from '../blocks/testimonials';
import { AskUs, Faq } from '../blocks/faq';
import { LighthouseArt } from '../composites/LighthouseArt';
import { Rating } from '../composites/Rating';
import { SignUp } from '../composites/SignUp';
import {
  AddDocsPicture,
  AskPicture,
  SharePicture,
} from '../composites/StepPictures';
import {
  FEATURES,
  FIGURES,
  LOGOS,
  PRODUCT,
  QUESTIONS,
  QUOTES,
  SIGN_UP,
} from '../content';
import { SCRIPT } from '../demo';

const STEPS = [
  {
    icon: 'folder-plus',
    title: 'Add your docs',
    text: 'Connect a drive or drop in files. Farbeam reads PDFs, Word files, sheets and slides.',
    picture: <AddDocsPicture />,
  },
  {
    icon: 'comments',
    title: 'Ask in plain words',
    text: 'Type a question the way you would ask a colleague, in the app, in your team chat or by email.',
    picture: <AskPicture />,
  },
  {
    icon: 'circle-check',
    title: 'Check, then share',
    text: 'Open the sources, copy the answer, or let Farbeam send it once you have said yes.',
    picture: <SharePicture />,
  },
];

export function Home() {
  return (
    <>
      <SplitHero
        eyebrow={
          <SoftTag icon="wand-magic-sparkles" isRounded>
            New: every answer shows its sources
          </SoftTag>
        }
        title="Ask your team's docs anything"
        text="Farbeam reads your handbook, policies and plans, then answers in plain words and shows where it found each answer. Try it on a made-up bike shop, right here."
        actions={
          <>
            <Button as={Link} to={SIGN_UP} color="primary" size="medium">
              <Icon name="rocket" />
              <span>Get started free</span>
            </Button>
            <Button as={Link} to="/#how" size="medium">
              <Icon name="circle-play" />
              <span>How it works</span>
            </Button>
          </>
        }
        footnote={<Rating />}
        art={<ChatDemo id="demo" script={SCRIPT} height="27rem" />}
        artSize="7"
      />

      <LogoRow
        caption="More than 4,000 teams ask Farbeam first"
        logos={LOGOS}
      />

      <Band id="features" aria-labelledby="features-title">
        <SectionHead
          id="features-title"
          icon="wand-magic-sparkles"
          eyebrow="Features"
          title="An assistant that shows its work"
          text="Answers your team can check, drafts they can send, and nothing done without a yes."
        />
        <FeatureGrid features={FEATURES} />
      </Band>

      <Band id="how" tone="muted" aria-labelledby="how-title">
        <SectionHead
          id="how-title"
          icon="route"
          eyebrow="How it works"
          title="From your docs to answers in an afternoon"
          text="No training and no setup project. Add what you already have, and start asking."
        />
        <Steps steps={STEPS} label="How Farbeam works" />
      </Band>

      <StatsBand figures={FIGURES} tone="primary" label="Farbeam in numbers" />

      <Band id="customers" aria-labelledby="customers-title">
        <SectionHead
          id="customers-title"
          icon="heart"
          eyebrow="Customers"
          title="Teams who ask Farbeam first"
          text="From a ferry line to a tea shop, people who would rather ask than search."
        />
        <Testimonials quotes={QUOTES} />
      </Band>

      <Band id="faq" tone="muted" aria-labelledby="faq-title">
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
            <AskUs icon="comments" title="Still curious?" email={PRODUCT.email}>
              <Paragraph>
                Ask the demo, or write to us. A person answers within a day.
              </Paragraph>
            </AskUs>
          }
        />
      </Band>

      <div id="get-started">
        <SplitHero
          headingLevel="h2"
          eyebrow={
            <SoftTag icon="rocket" isRounded>
              Get started
            </SoftTag>
          }
          title="Light up what your team already knows"
          text="Free for up to three people, with 100 questions a month. Add your first docs in two minutes, and start asking."
          footnote={<SignUp />}
          art={<LighthouseArt />}
        />
      </div>
    </>
  );
}
