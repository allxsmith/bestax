import { Button, Container, Flex, Section } from '@allxsmith/bestax-bulma';
import { lookedAt } from '../alerts';
import { pieces } from '../data/products';
import { useKept } from '../list';
import { DisplayTitle } from './DisplayTitle';
import { focusOn } from './focus';
import { PieceGrid } from './PieceGrid';

/** The pieces looked at before this one. */
export function LookedAt({ except }: { except: string }) {
  const before = pieces(useKept(lookedAt).filter(id => id !== except)).slice(
    0,
    4
  );
  if (before.length === 0) return null;
  return (
    <Section>
      <Container>
        <Flex justifyContent="space-between" alignItems="center" mb="5">
          <DisplayTitle as="h2" textSize="2" mb="0">
            You looked at these
          </DisplayTitle>
          <Button
            size="small"
            aria-label="Clear what you looked at"
            onClick={() => {
              lookedAt.set([]);
              focusOn('piece-title');
            }}
          >
            Clear
          </Button>
        </Flex>
        <PieceGrid pieces={before} />
      </Container>
    </Section>
  );
}
