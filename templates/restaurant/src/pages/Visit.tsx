import {
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from '../blocks/faq';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { EmberBand } from '../composites/EmberBand';
import { FindUs } from '../composites/FindUs';
import { HoursCard } from '../composites/HoursCard';
import { PageIntro } from '../composites/PageIntro';
import { TeamGrid } from '../composites/TeamGrid';
import { FAQ, PLACE } from '../content';

export function Visit() {
  return (
    <>
      <EmberBand>
        <PageIntro
          icon="location-dot"
          crumb="Visit us"
          title="Visit us"
          text="On the harbor in Port Ellery, two minutes from the Harbor Steps. Here is when we're open, and how to find us."
        />
      </EmberBand>
      <Band tone="muted">
        <Columns isDesktop gap="5">
          <Column>
            <HoursCard />
          </Column>
          <Column>
            <FindUs />
          </Column>
        </Columns>
      </Band>
      <Band aria-labelledby="team">
        <SectionHead
          id="team"
          icon="users"
          eyebrow="Our team"
          title="The people by the fire"
          text="Three of the twenty-two people who cook, pour and look after you."
        />
        <TeamGrid />
      </Band>
      <Band tone="muted" id="questions" aria-labelledby="questions-title">
        <Faq
          questions={FAQ}
          head={
            <SectionHead
              id="questions-title"
              icon="circle-question"
              eyebrow="Questions"
              title="Good to know before you come"
              align="left"
            />
          }
          aside={
            <AskUs icon="headset" title="Anything else?">
              <Paragraph>
                Call from 2 PM, Tuesday to Sunday. Someone from the floor
                answers.
              </Paragraph>
              <Button
                as="a"
                href={PLACE.phoneHref}
                color="primary"
                size="small"
                mt="3"
              >
                <Icon name="phone" />
                <span>{PLACE.phone}</span>
              </Button>
            </AskUs>
          }
        />
      </Band>
    </>
  );
}
