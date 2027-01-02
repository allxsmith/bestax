import { Link as RouterLink } from 'react-router';
import {
  Button,
  Container,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Beside } from '../composites/Beside.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { Street } from '../composites/Street.tsx';
import { ALL_MONTHS, BUILD_MONTHS, OUR_PART } from '../costs.ts';
import { inWords } from '../format.ts';
import { projectOf } from '../projects.ts';
import { useYours } from '../yours.tsx';

const small = projectOf('tern-street');

const QUESTIONS = [
  {
    asked: 'How long does it take?',
    answer: `A house is about ${ALL_MONTHS} months, and ${
      BUILD_MONTHS * 2 === ALL_MONTHS
        ? 'half of that'
        : `${inWords(BUILD_MONTHS)} of them`
    } is building.`,
  },
  {
    asked: 'Do you do small jobs?',
    answer: `Yes. ${small?.name} is two rooms, ${small?.wide} feet wide.`,
  },
  {
    asked: 'What do you charge?',
    answer: `${OUR_PART === 0.1 ? 'A tenth' : `${OUR_PART * 100}%`} of what the building costs, paid as each step ends.`,
  },
];

export function StreetPage() {
  const { size } = useYours();
  return (
    <div className="page">
      <Container>
        <PageHead title="Everything we’ve built, on one street">
          All at one scale. The people are there so you can see how big things
          are.
        </PageHead>
      </Container>
      <Street />
      <Container className="after-street">
        <div>
          <Title as="h2">Where would yours go?</Title>
          <Paragraph className="lead">
            Say how big, and we’ll stand it next to one we’ve built, with what
            it might cost.
          </Paragraph>
          <Beside size={size} long={130} />
          <Button as={RouterLink} to="/yours" color="primary">
            <span>Put yours on the street</span>
            <Icon name="arrow-right" size="small" />
          </Button>
        </div>
        <div>
          <Title as="h2">Three things people ask</Title>
          <div className="ruled">
            {QUESTIONS.map(({ asked, answer }) => (
              <div key={asked}>
                <Title as="h3">{asked}</Title>
                <Paragraph className="quiet">{answer}</Paragraph>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
