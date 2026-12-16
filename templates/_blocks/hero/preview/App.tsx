import { Box, Button, Icon, Stat, Stats, Tag } from '@allxsmith/bestax-bulma';
import { SplitHero } from './blocks/hero';

// The block on its own, with a box of figures where a scene would go.
export default function App() {
  return (
    <SplitHero
      eyebrow={
        <Tag isRounded color="primary" isLight>
          <Icon name="leaf" size="small" />
          <span>Open late on Thursdays</span>
        </Tag>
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
  );
}
