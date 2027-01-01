import {
  Container,
  Group,
  Section,
  Stack,
  Title,
} from '@allxsmith/bestax-bulma';
import { HumbrookMark } from './blocks/humbrook-mark';

// Bulma sets `color` on the body alone, so a half in the other scheme sets
// its own.
const SCHEME_TEXT = { color: 'var(--bulma-text)' };

// The mark on a light page and a dark one: large, beside the name, and down
// to a browser tab's size.
export default function App() {
  return (['light', 'dark'] as const).map(theme => (
    <div key={theme} data-theme={theme}>
      <Section bgColor="scheme-main" style={SCHEME_TEXT}>
        <Container>
          <Stack>
            <Group>
              <HumbrookMark size={128} label="Humbrook" />
              <HumbrookMark size={96} isTile label="Humbrook, on its tile" />
            </Group>
            <Group>
              <HumbrookMark size={36} />
              <Title as="p" size="3">
                Humbrook
              </Title>
            </Group>
            <Group>
              {[32, 24, 16].map(size => (
                <HumbrookMark key={size} size={size} isTile />
              ))}
              {[32, 24, 16].map(size => (
                <HumbrookMark key={size} size={size} />
              ))}
            </Group>
          </Stack>
        </Container>
      </Section>
    </div>
  ));
}
