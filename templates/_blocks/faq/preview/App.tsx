import { Container, Paragraph, Section, Title } from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from './blocks/faq';

// The block on its own, with an invented bookshop's questions.
export default function App() {
  return (
    <Section>
      <Container>
        <Faq
          head={
            <Title as="h1" textSize="3" textWeight="bold">
              Questions, answered
            </Title>
          }
          aside={
            <AskUs icon="envelope" title="Still curious?">
              <Paragraph>
                Write to hello@fernhillbooks.example and a person answers within
                a day.
              </Paragraph>
            </AskUs>
          }
          questions={[
            {
              question: "Can you order a book I can't find?",
              answer:
                'Yes. Most books arrive in two or three days, and we text you when yours is in.',
            },
            {
              question: 'Do you buy used books?',
              answer: 'On Saturday mornings, for store credit or cash.',
            },
            {
              question: 'Is the reading room free?',
              answer: 'Always, and you can bring a book from anywhere.',
            },
          ]}
        />
      </Container>
    </Section>
  );
}
