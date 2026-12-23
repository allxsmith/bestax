import { Container, Section } from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { Steps } from '../blocks/steps';
import { useTitle } from '../composites/useTitle';
import { Head, PageHead } from '../composites/Words';
import { WorkshopCard } from '../composites/WorkshopCard';
import { NIGHT, WORKSHOPS } from '../content';

export function Workshops() {
  useTitle('Workshops');
  return (
    <>
      <PageHead
        over="Workshops"
        title="Come out at night with me"
        text="Small groups, three days, two nights on location. I bring the forecast and the cocoa, and you bring a camera and warm socks."
      />
      <Section>
        <Container>
          {WORKSHOPS.map(workshop => (
            <WorkshopCard
              key={workshop.name}
              workshop={workshop}
              headingLevel="h2"
            />
          ))}
        </Container>
      </Section>
      <Band tone="muted" aria-labelledby="night">
        <Head
          id="night"
          over="How a night out goes"
          title="From the forecast to the first frame"
        />
        <Steps steps={NIGHT} label="How a night out goes" />
      </Band>
    </>
  );
}
