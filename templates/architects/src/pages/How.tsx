import { Link as RouterLink } from 'react-router';
import {
  Button,
  Container,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';
import { A_HOUSE, ALL_MONTHS, OUR_FEE, STEPS } from '../costs.ts';
import { count, dollars, inWords } from '../format.ts';

const LONGEST = Math.max(...STEPS.map(({ months }) => months));

/** The steps as stairs, each as wide as it's long. */
const Stairs = () => (
  <div
    className="stairs"
    style={{
      gridTemplateColumns: STEPS.map(({ months }) => `${months}fr`).join(' '),
    }}
    aria-hidden
  >
    {STEPS.map(({ name, months }, index) => (
      <div key={name}>
        <div style={{ height: `${((index + 0.47) / STEPS.length) * 88}%` }} />
        <span>{months === 1 ? '1 mo' : `${months} months`}</span>
      </div>
    ))}
  </div>
);

export const How = () => (
  <Container className="page how">
    <PageHead title={`${ALL_MONTHS} months, in ${inWords(STEPS.length)} steps`}>
      This is a house. Each step is as wide as it is long, and you can stop at
      the end of any of them.
    </PageHead>
    <Stairs />
    <ol className="steps" role="list">
      {STEPS.map(({ name, months, share, what, you }) => (
        <li key={name}>
          <div
            className="step-long"
            style={{ width: `${(months / LONGEST) * 100}%` }}
            aria-hidden
          />
          <Title as="h2">{name}</Title>
          <Paragraph className="quiet">{count(months, 'month')}</Paragraph>
          <Paragraph>{what}</Paragraph>
          <Paragraph>
            <span className="quiet">You: </span>
            <strong>{you}</strong>
          </Paragraph>
          <Paragraph>
            <strong>{dollars((OUR_FEE * share) / 100)}</strong>
          </Paragraph>
        </li>
      ))}
    </ol>
    <Paragraph className="in-all">
      That’s <strong>{dollars(OUR_FEE)}</strong> for us, on a house that costs{' '}
      {dollars(A_HOUSE)} to build. You pay each part when that step is done.
    </Paragraph>
    <Button as={RouterLink} to="/yours" color="primary">
      <span>Put yours on the street</span>
      <Icon name="arrow-right" size="small" />
    </Button>
  </Container>
);
