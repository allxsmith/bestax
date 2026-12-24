import { Span } from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

/** The mark, a prompt's worth of letters, and the name beside it. */
export function Brand({ inverted }: { inverted?: boolean }) {
  return (
    <Span display="flex" alignItems="center" gap="2">
      <Span
        bgColor="primary"
        textColor="white"
        fontFamily="monospace"
        textWeight="bold"
        radius="normal"
        px="2"
        py="1"
        aria-hidden="true"
      >
        to
      </Span>
      <Span
        textWeight="bold"
        textSize="5"
        textColor={inverted ? 'white' : undefined}
      >
        {SITE.name}
      </Span>
    </Span>
  );
}
