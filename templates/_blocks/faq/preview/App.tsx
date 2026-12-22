import { Container, Paragraph, Section, Title } from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from './blocks/faq';

// The block on its own, with an invented bookshop's questions, and an
// address with a button that copies it in the box beside them, then a list
// with no head, across the page.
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
            <AskUs
              icon="envelope"
              title="Still curious?"
              email="hello@fernhillbooks.example"
            >
              <Paragraph>
                Write to us and a person answers within a day.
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
        <Title as="h2" textSize="4" mt="6" mb="4">
          About the club
        </Title>
        <Faq
          aside={<Paragraph>Anything else? Ask at the desk.</Paragraph>}
          questions={[
            {
              question: 'Can I pause my books?',
              answer: 'For up to three months a year.',
            },
            {
              question: 'Can I give a membership?',
              answer: 'Yes, and we wrap the first book.',
            },
          ]}
        />
      </Container>
    </Section>
  );
}
