import { Column, Columns } from '@allxsmith/bestax-bulma';
import {
  Band,
  Eyebrow,
  IconTile,
  SectionHead,
  SoftTag,
} from './blocks/marketing-kit';

// The kit on its own: a section head on each band tone, the icon tiles and a
// tag. The attributes on the parts are what test/browser.mjs looks for.
export default function App() {
  return (
    <>
      <Band aria-labelledby="plain">
        <SectionHead
          id="plain"
          icon="wand-magic-sparkles"
          eyebrow="Features"
          title="A section head"
          text="An eyebrow, a size 3 heading and a line under it."
        />
        <Columns isMobile isCentered>
          {(['primary', 'success'] as const).map(tone => (
            <Column key={tone} isNarrow>
              <IconTile
                name="tooth"
                tone={tone}
                aria-label={`A tooth on ${tone}`}
              />
            </Column>
          ))}
          <Column isNarrow>
            <SoftTag data-part="tag">A soft tag</SoftTag>
          </Column>
        </Columns>
      </Band>
      <Band tone="muted" aria-label="The muted band">
        <SectionHead
          data-part="left head"
          icon="heart"
          eyebrow="Muted band"
          title="On the scheme's second shade"
          align="left"
        />
      </Band>
      <Band tone="primary" aria-labelledby="primary">
        <SectionHead
          id="primary"
          data-part="centered head"
          eyebrow="On primary"
          title="White words on primary"
          onPrimary
        />
        <Columns isMobile isCentered>
          <Column isNarrow>
            <IconTile name="rocket" tone="on-primary" />
          </Column>
          <Column isNarrow>
            <Eyebrow icon="star" onPrimary data-part="eyebrow">
              A white eyebrow
            </Eyebrow>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
