import {
  Box,
  Button,
  Icon,
  Stat,
  Stats,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import { BackdropHero, SplitHero } from './blocks/hero';

// The block on its own: the split hero, with a box of figures where a scene
// would go, and the backdrop hero, with nothing behind its words.
export default function App() {
  return (
    <>
      <SplitHero
        eyebrow={
          <PaleTag isRounded color="primary">
            <Icon name="leaf" size="small" />
            <span>Open late on Thursdays</span>
          </PaleTag>
        }
        title="Books for every kind of reader."
        text="An invented bookshop on a quiet corner, with a reading room, a café and an event most weeks."
        actions={
          <>
            <Button color="primary" size="medium">
              <Icon name="book-open" />
              <span>Browse the shelves</span>
            </Button>
            <Button size="medium">
              <Icon name="calendar" />
              <span>See what's on</span>
            </Button>
          </>
        }
        footnote="Open every day but Monday."
        art={
          <Box>
            <Stats minCol={8} gap={4}>
              <Stat label="Books on the shelves" value={18210} locale="en-US" />
              <Stat label="Events this month" value={12} locale="en-US" />
            </Stats>
          </Box>
        }
      />
      <BackdropHero backdrop={null}>
        <Title as="p" textSize="2" textWeight="bold" textColor="white">
          Readings every Thursday night
        </Title>
        <SubTitle as="p" textSize="5" textColor="primary" colorShade="90">
          A dark band whose picture fills it from a tablet up.
        </SubTitle>
      </BackdropHero>
    </>
  );
}
