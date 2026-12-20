import {
  Container,
  CopyButton,
  Flex,
  Paragraph,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { AskUs, Faq } from './blocks/faq';

const EMAIL = 'hello@fernhillbooks.example';

// The block on its own, with an invented bookshop's questions, and an
// address with a button that copies it in the box beside them.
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
                Write to us and a person answers within a day.
              </Paragraph>
              <Flex alignItems="center" flexWrap="wrap" gap="2" mt="2">
                <Strong textColor="primary" colorShade="on-scheme">
                  {EMAIL}
                </Strong>
                <CopyButton
                  value={EMAIL}
                  showLabel={false}
                  size="small"
                  labels={{ copy: 'Copy the address' }}
                />
              </Flex>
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
