import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Grid,
  Icon,
  Paragraph,
  SegmentedControl,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Eyebrow, IconTile } from '../blocks/marketing-kit';
import { NoAdvice } from '../composites/NoAdvice';
import { NoteFigure } from '../composites/NoteFigure';
import { PageOpening } from '../composites/PageOpening';
import { KINDS, notes, type Note } from '../data/research';

/** The notes: how the invented companies work, and what the words mean. */
export function Research() {
  const all = notes();
  const [first] = all;
  return (
    <>
      <PageOpening
        icon="book-open"
        eyebrow="Research"
        title="Read about a company before you press Buy."
        text="Short notes on the invented companies here, and on the words brokers use. They explain, and none of them tells you what to buy."
      >
        <Columns isDesktop isVCentered gap="6">
          <Column>
            <Eyebrow>{first.kind}</Eyebrow>
            <Title as="h2" textSize="2" textSizeMobile="3" mt="3" mb="3">
              {first.title}
            </Title>
            <Paragraph textSize="5" mb="4">
              {first.dek}
            </Paragraph>
            <Button as={Link} to={`/research/${first.slug}`} color="primary">
              <Span>Read the note</Span>
              <Icon name="arrow-right" />
            </Button>
            <Span ml="3" textSize="7">
              {first.minutes} min
            </Span>
          </Column>
          <Column>{first.chart && <NoteFigure chart={first.chart} />}</Column>
        </Columns>
      </PageOpening>
      <Section bgColor="scheme-main-bis">
        <Container>
          <NoteList list={all} />
          <Block mt="6">
            <NoAdvice />
          </Block>
        </Container>
      </Section>
    </>
  );
}

/**
 * The notes to pick from: every one of a kind, or all but the first, which the
 * page opens with.
 */
function NoteList({ list }: { list: Note[] }) {
  const [kind, setKind] = useState('All');
  const shown =
    kind === 'All' ? list.slice(1) : list.filter(note => note.kind === kind);
  return (
    <>
      <SegmentedControl
        aria-label="Which notes"
        size="small"
        color="primary"
        mb="5"
        value={kind}
        onChange={setKind}
      >
        {['All', ...KINDS].map(name => (
          <SegmentedControl.Segment key={name} value={name}>
            {name}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      <Grid
        isFixed
        fixedCols={1}
        fixedColsTablet={2}
        fixedColsDesktop={3}
        gap={5}
      >
        {shown.map(note => (
          <Cell key={note.slug}>
            <Box
              fullHeight
              display="flex"
              flexDirection="column"
              alignItems="flex-start"
            >
              <IconTile name={note.icon} />
              <Paragraph textSize="7" mt="4">
                {note.kind} · {note.when} · {note.minutes} min
              </Paragraph>
              <Title as="h2" textSize="5" mt="1" mb="2">
                <Link to={`/research/${note.slug}`}>{note.title}</Link>
              </Title>
              <Paragraph>{note.dek}</Paragraph>
            </Box>
          </Cell>
        ))}
      </Grid>
    </>
  );
}
