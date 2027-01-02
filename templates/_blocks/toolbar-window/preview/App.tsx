import {
  Button,
  Container,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { ToolbarWindow } from './blocks/toolbar-window';

/** A small window in a drawn toolbar. */
export default function App() {
  return (
    <Section>
      <Container style={{ maxWidth: 402 }}>
        <ToolbarWindow isFramed mark={<Icon name="leaf" size="small" />}>
          <div className="p-5">
            <Title as="h1" size="4">
              Three new notes
            </Title>
            <Paragraph mb="4">
              This is the window the extension’s button opens, drawn by the same
              code as the site.
            </Paragraph>
            <Button color="primary">Read them</Button>
          </div>
        </ToolbarWindow>
      </Container>
    </Section>
  );
}
