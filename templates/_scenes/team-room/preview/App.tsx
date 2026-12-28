import { useEffect, useState } from 'react';
import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  TeamRoom,
  type TeamRoomKind,
  type TeamRoomProps,
} from './scenes/team-room';

type Pose = NonNullable<TeamRoomProps['pose']>;

const ROOMS: Record<TeamRoomKind, string> = {
  workbench: 'Workbench',
  kitchen: 'Kitchen',
  train: 'Train seat',
  shed: 'Garden shed',
  studio: 'Studio',
  meeting: 'Meeting room',
};
const kinds = Object.keys(ROOMS) as TeamRoomKind[];

const POSES: { value: Pose; label: string }[] = [
  { value: 'rest', label: 'Sit' },
  { value: 'lean', label: 'Lean in' },
  { value: 'nod', label: 'Nod' },
  { value: 'hand', label: 'Hand up' },
];

// Bulma sets `color` on the body alone, so a half in the other scheme sets
// its own, or its captions keep the page's.
const SCHEME_TEXT = { color: 'var(--bulma-text)' };

/** Whether the page is the card's, kept up to date as the hash changes. */
function useCard() {
  const [card, setCard] = useState(() => window.location.hash === '#card');
  useEffect(() => {
    const changed = () => setCard(window.location.hash === '#card');
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  return card;
}

// Every room in daylight on a light page and by lamplight on a dark one, at a
// desktop tile's size and a phone's, in the pose the control picks. At `#card`
// the page shows one room alone, the picture the gallery uses.
export default function App() {
  const card = useCard();
  const [pose, setPose] = useState<Pose>('rest');
  if (card) return <TeamRoom fit="cover" style={{ height: '100vh' }} />;
  return (
    <>
      <Section>
        <Container>
          <Title as="h1">Team room</Title>
          <SegmentedControl
            aria-label="What everyone does"
            value={pose}
            onChange={value => setPose(value as Pose)}
          >
            {POSES.map(({ value, label }) => (
              <SegmentedControl.Segment key={value} value={value}>
                {label}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </Container>
      </Section>
      {(['light', 'dark'] as const).map(theme => (
        <div key={theme} data-theme={theme}>
          <Section bgColor="scheme-main" style={SCHEME_TEXT}>
            <Container>
              <Title as="h2" size="4">
                On a {theme} page
              </Title>
              <Columns isMultiline>
                {kinds.map((kind, at) => (
                  <Column key={kind} sizeTablet="half" sizeDesktop="one-third">
                    <TeamRoom
                      kind={kind}
                      pose={pose}
                      seed={at + 1}
                      palette={theme === 'dark' ? 'night' : 'day'}
                    />
                    <Paragraph mt="2">{ROOMS[kind]}</Paragraph>
                  </Column>
                ))}
              </Columns>
              <Title as="h2" size="5">
                At the size of a phone&rsquo;s tile
              </Title>
              <Columns isMobile isMultiline>
                {kinds.map((kind, at) => (
                  <Column
                    key={kind}
                    sizeMobile="half"
                    sizeTablet="one-third"
                    sizeDesktop="2"
                  >
                    <TeamRoom
                      kind={kind}
                      pose={pose}
                      seed={at + 1}
                      palette={theme === 'dark' ? 'night' : 'day'}
                      fit="cover"
                      style={{ height: 206 }}
                    />
                  </Column>
                ))}
              </Columns>
            </Container>
          </Section>
        </div>
      ))}
    </>
  );
}
