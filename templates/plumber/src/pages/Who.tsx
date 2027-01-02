import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Box,
  Column,
  Columns,
  Container,
  Link,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';
import { Panel } from '../composites/Panel.tsx';
import { between, onDay } from '../format.ts';
import { PLUMBERS, PROMISES } from '../site.ts';
import { useLoaded } from '../useLoaded.ts';
import { visits } from '../visits/index.ts';

/** When one of them is next free, and the way to book it. */
function NextFree({ plumber }: { plumber: string }) {
  const { value: slots } = useLoaded(visits.times);
  const next = slots?.find(slot => slot.plumber === plumber);
  return (
    <Link
      as={RouterLink}
      to={next ? `/book?time=${encodeURIComponent(next.id)}` : '/book'}
      className="more"
    >
      {next
        ? `Free ${onDay(next.start)}, ${between(next)}`
        : 'See the free times'}
    </Link>
  );
}

export const Who = () => (
  <Container className="plain">
    <PageHead title="Two plumbers and a van each" />
    <Columns>
      {PLUMBERS.map(({ id, name, about }) => (
        <Column key={id}>
          <Box className="person">
            <Avatar name={name} aria-hidden />
            <Title as="h2">{name}</Title>
            <Paragraph>{about}</Paragraph>
            <NextFree plumber={id} />
          </Box>
        </Column>
      ))}
    </Columns>
    <Columns>
      {PROMISES.map(({ title, text }) => (
        <Column key={title}>
          <Panel title={title} className="promise">
            <Paragraph>{text}</Paragraph>
          </Panel>
        </Column>
      ))}
    </Columns>
  </Container>
);
