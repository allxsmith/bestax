import { useState } from 'react';
import {
  Button,
  Buttons,
  ColorSwatch,
  Column,
  Columns,
  Container,
  Lightbox,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import {
  MediaGallery,
  useDrawnViewer,
  type MediaItem,
} from './blocks/media-gallery';
import { Jug, labelOf, type View } from './Pictures';

const GLAZES = [
  { name: 'Moss', color: '#5f7a52' },
  { name: 'Clay', color: '#b8623f' },
  { name: 'Ink', color: '#33415c' },
];

const VIEWS: View[] = ['whole', 'handle', 'cups', 'rim'];

const pictures = (glaze: string): MediaItem[] =>
  VIEWS.map(view => ({
    alt: labelOf(view),
    picture: <Jug glaze={glaze} view={view} />,
    caption: labelOf(view),
  }));

// `?one` in the address leaves the second gallery a single picture.
const one = new URLSearchParams(window.location.search).has('one');

// A layout of the page's own, over the viewer alone.
function Wall({ items }: { items: MediaItem[] }) {
  const { openAt, viewer } = useDrawnViewer(items);
  return (
    <>
      <Buttons>
        {items.map((item, at) => (
          <Button
            key={item.alt}
            size="small"
            aria-haspopup="dialog"
            onClick={event => {
              event.currentTarget.focus({ preventScroll: true });
              void openAt(at);
            }}
          >
            {item.alt}
          </Button>
        ))}
      </Buttons>
      <Lightbox {...viewer} ariaLabel="The wall" />
    </>
  );
}

// The block on its own, with an invented potter's jug: its thumbnails under
// the picture and beside it, and a glaze to pick, which redraws every
// picture, the viewer's too.
export default function App() {
  const [glaze, setGlaze] = useState(GLAZES[0]);
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="3" textWeight="bold">
          The Harrow jug
        </Title>
        <Buttons mb="5" role="group" aria-label="Glaze">
          {GLAZES.map(each => (
            <Button
              key={each.name}
              isRounded
              aria-pressed={each.name === glaze.name}
              color={each.name === glaze.name ? 'primary' : undefined}
              isOutlined={each.name === glaze.name}
              onClick={() => setGlaze(each)}
            >
              <ColorSwatch
                color={each.color}
                size="small"
                isRounded
                aria-hidden
                mr="2"
              />
              {each.name}
            </Button>
          ))}
        </Buttons>
        <Columns gap="6">
          <Column>
            <MediaGallery items={pictures(glaze.color)} count />
          </Column>
          <Column>
            <MediaGallery
              thumbs="side"
              ariaLabel="The jug, once more"
              items={pictures(glaze.color).slice(0, one ? 1 : undefined)}
              badge={
                <PaleTag color="primary" isRounded>
                  New
                </PaleTag>
              }
            />
          </Column>
        </Columns>
        <Title as="h2" textSize="5" mt="6">
          On a wall of your own
        </Title>
        <Wall items={pictures(glaze.color)} />
      </Container>
    </Section>
  );
}
