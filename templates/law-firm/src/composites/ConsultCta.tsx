import { Container, Section } from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { CallButton, ConsultButton } from './ConsultButton';
import { Eyebrow } from './Type';

/** The band most pages end on: the free first meeting. */
export function ConsultCta() {
  return (
    <Section aria-labelledby="consult-cta">
      <Container>
        <CallToAction
          tone="deep"
          titleId="consult-cta"
          eyebrow={<Eyebrow onDark>Free first consultation</Eyebrow>}
          title="Talk to us about your matter"
          text="Thirty minutes with an attorney, in person or by video. We’ll tell you plainly whether we can help."
          actions={
            <>
              <ConsultButton color="warning" size="medium" />
              <CallButton color="white" isOutlined size="medium" />
            </>
          }
        />
      </Container>
    </Section>
  );
}
