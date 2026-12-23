import {
  Button,
  Buttons,
  Cell,
  Grid,
  Icon,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from '../blocks/faq';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { CompareTable } from '../blocks/pricing';
import { IconRow } from '../composites/IconRow';
import { PageIntro } from '../composites/PageIntro';
import { Passes } from '../composites/Passes';
import { Plans } from '../composites/Plans';
import { CLUB, COMPARE, INCLUDED, PLANS, QUESTIONS } from '../content';

export function Memberships() {
  return (
    <>
      <PageIntro
        icon="id-card"
        crumb="Memberships"
        title="Memberships"
        text="Month to month, no joining fee, 30 days notice to cancel. Pay for a year and two months are on us."
      />
      <Band aria-labelledby="plans-title">
        <SectionHead
          id="plans-title"
          icon="id-card"
          eyebrow="Month to month"
          title="Pick how you train"
        />
        <Plans />
      </Band>
      <Band tone="soft" aria-labelledby="included-title">
        <SectionHead
          id="included-title"
          icon="circle-check"
          eyebrow="Every membership"
          title="Always included"
        />
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={4}
          gap={5}
        >
          {INCLUDED.map(([icon, title, text]) => (
            <Cell key={title}>
              <IconRow icon={icon} title={title} text={text} onSoft />
            </Cell>
          ))}
        </Grid>
      </Band>
      <Band id="passes" aria-labelledby="passes-title">
        <SectionHead
          id="passes-title"
          icon="ticket"
          eyebrow="No commitment"
          title="Drop in instead"
          text="Class packs and day passes, bought at the desk."
        />
        <Passes />
      </Band>
      <Band tone="muted" aria-labelledby="compare-title">
        <SectionHead
          id="compare-title"
          icon="table-columns"
          eyebrow="Side by side"
          title="Compare memberships"
        />
        <CompareTable plans={PLANS} groups={COMPARE} />
      </Band>
      <Band id="questions" aria-labelledby="questions-title">
        <Faq
          questions={QUESTIONS}
          head={
            <SectionHead
              id="questions-title"
              icon="circle-question"
              eyebrow="Questions"
              title="Good questions"
              align="left"
            />
          }
          aside={
            <AskUs icon="headset" title="Still wondering?">
              <Paragraph>
                Call the desk or drop in. We’re happy to show you around without
                a class.
              </Paragraph>
              <Buttons mt="3">
                <Button
                  as="a"
                  href={CLUB.phoneHref}
                  color="primary"
                  size="small"
                >
                  <Icon name="phone" />
                  <span>{CLUB.phone}</span>
                </Button>
                <Button as="a" href={`mailto:${CLUB.email}`} size="small">
                  <Icon name="envelope" />
                  <span>Email us</span>
                </Button>
              </Buttons>
            </AskUs>
          }
        />
      </Band>
    </>
  );
}
