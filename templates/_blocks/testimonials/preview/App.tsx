import { Container, Section } from '@allxsmith/bestax-bulma';
import { Testimonials } from './blocks/testimonials';

// The block on its own, with invented customers.
export default function App() {
  return (
    <Section bgColor="scheme-main-bis">
      <Container>
        <Testimonials
          quotes={[
            {
              quote:
                'They found a book I had been looking for since I was nine. I cried a little in the shop.',
              name: 'Priya Raman',
              role: 'Reader since 2019',
            },
            {
              quote:
                'The reading room is the calmest place in town, and nobody minds how long you stay.',
              name: 'Marcus Ode',
              role: 'Reader since 2021',
            },
            {
              quote:
                'Our book club has met here for six years. The staff always save us the big table.',
              name: 'Lena Fischer',
              role: 'Reader since 2018',
            },
          ]}
        />
      </Container>
    </Section>
  );
}
