import {
  Box,
  Button,
  Container,
  Flex,
  Paragraph,
  Section,
  Stat,
  Stats,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  LiveProvider,
  LiveToggle,
  between,
  series,
  useLive,
  useLiveSeries,
  useLiveValue,
} from './blocks/live-data';

// The block on its own: three figures and a window of values, all moving
// with the clock, and the switch that stops them.
function Figures() {
  const { tick, advance } = useLive();
  const online = useLiveValue(
    342,
    (v, draw) => Math.round(v + between(draw, -9, 9)),
    1
  );
  const rate = useLiveValue(
    842,
    (v, draw) => Math.round(v + between(draw, -40, 40)),
    2
  );
  const window = useLiveSeries(
    () => series(7, 8, { start: 640, step: 30 }).map(Math.round),
    (last, draw) => Math.round(last + between(draw, -30, 32)),
    3
  );
  return (
    <>
      <Stats minCol={12} gap={4} mb="5">
        <Stat label="Members online" value={online} locale="en-US" />
        <Stat label="Requests a second" value={rate} locale="en-US" />
        <Stat label="Ticks so far" value={tick} locale="en-US" />
      </Stats>
      <Paragraph textColor="grey" mb="2">
        The last eight values of a series
      </Paragraph>
      <Tags>
        {window.map((value, k) => (
          <Tag key={k} color={k === window.length - 1 ? 'primary' : undefined}>
            {value}
          </Tag>
        ))}
      </Tags>
      <Button size="small" mt="4" onClick={advance}>
        Tick once
      </Button>
    </>
  );
}

export default function App() {
  return (
    <LiveProvider every={1500}>
      <Section>
        <Container>
          <Box>
            <Flex justifyContent="space-between" alignItems="center" mb="5">
              <Title as="h1" size="4" mb="0">
                Live data
              </Title>
              <LiveToggle />
            </Flex>
            <Figures />
          </Box>
        </Container>
      </Section>
    </LiveProvider>
  );
}
