import {
  Box,
  Container,
  Level,
  Paragraph,
  Section,
  Theme,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  SchemeSwitch,
  SchemeToggle,
  useColorMode,
} from './blocks/color-scheme';

// The block on its own: the navbar's toggle and the footer's switch, on
// one store, with the root Theme taking its mode. At #store there is no
// Theme, as in a project that has none, and the store writes the attribute
// by itself.
export default function App() {
  const { mode } = useColorMode();
  if (window.location.hash === '#store') return <Showcase />;
  return (
    <Theme isRoot colorMode={mode}>
      <Showcase />
    </Theme>
  );
}

function Showcase() {
  const { mode, scheme } = useColorMode();
  return (
    <Section>
      <Container>
        <Box>
          <Level>
            <Level.Left>
              <Level.Item>
                <div>
                  <Title as="h1" textSize="4">
                    Color scheme
                  </Title>
                  <Paragraph role="status">
                    You picked {mode}, so the page is {scheme}.
                  </Paragraph>
                </div>
              </Level.Item>
            </Level.Left>
            <Level.Right>
              <Level.Item>
                <SchemeToggle />
              </Level.Item>
              <Level.Item>
                <SchemeSwitch />
              </Level.Item>
            </Level.Right>
          </Level>
        </Box>
      </Container>
    </Section>
  );
}
