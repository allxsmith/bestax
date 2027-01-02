import { Link as RouterLink } from 'react-router';
import { Container, Link, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { Lines } from '../composites/Lines.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { Roof } from '../drawings/marks.tsx';
import { capital, inWords } from '../format.ts';
import { projectOf } from '../projects.ts';
import { PEOPLE, TAKING_ON } from '../site.ts';

export const Who = () => (
  <Container className="page">
    <PageHead
      title={`${capital(inWords(PEOPLE.length))} people, over a boat shop`}
    />
    <ul className="people" role="list">
      {PEOPLE.map(({ name, about, ask, roof }) => (
        <li key={name}>
          <Roof roof={roof} />
          <Title as="h2">{name}</Title>
          <Paragraph>{about}</Paragraph>
          <Paragraph className="quiet">
            Ask about{' '}
            <Link as={RouterLink} to={`/buildings/${ask}`}>
              {projectOf(ask)?.name}
            </Link>
          </Paragraph>
        </li>
      ))}
    </ul>
    <div className="pair">
      <section>
        <Title as="h2">What we won’t do</Title>
        <Paragraph>
          We don’t knock down what can be fixed, and we don’t draw anything we
          couldn’t explain to your neighbors. We take four new projects a year,
          so you’ll know everybody here by name.
        </Paragraph>
      </section>
      <section>
        <Title as="h2">Taking on now</Title>
        <Lines rows={TAKING_ON} />
      </section>
    </div>
  </Container>
);
