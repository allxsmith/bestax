import { Span, Tag } from '@allxsmith/bestax-bulma';
import { shortDay } from '../dates';
import { OPENS, WAVE } from '../line';

/** Where the beta is, over the headline. */
export function BetaTag({ isOpen }: { isOpen: boolean }) {
  return (
    <Tag
      isRounded
      size="medium"
      backgroundColor="primary"
      backgroundColorShade="soft"
    >
      <span className="tape-dot" aria-hidden="true" />
      <Span
        fontFamily="monospace"
        textSize="7"
        textColor="primary"
        colorShade="on-scheme"
      >
        private beta · wave {WAVE.next}{' '}
        {isOpen ? 'is open' : `opens ${shortDay(OPENS)}`}
      </Span>
    </Tag>
  );
}
