import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Buttons,
  Container,
  Input,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from './blocks/lost-focus';

// The block on its own: a list whose rows go with the button that removes
// them, now or a second later, and a field to go to in the meantime.
const NOTES = ['Milk', 'Bread', 'Apples', 'Rice'];

export default function App() {
  const [notes, setNotes] = useState(NOTES);
  const hadRef = useRef(notes.length);
  useEffect(() => {
    if (notes.length < hadRef.current)
      focusIfLost(document.getElementById('list'));
    hadRef.current = notes.length;
  }, [notes]);
  const remove = (note: string) =>
    setNotes(now => now.filter(one => one !== note));
  return (
    <main tabIndex={-1}>
      <Section>
        <Container>
          <Title as="h1" id="list" tabIndex={-1} textSize="4">
            Shopping list
          </Title>
          <Paragraph mb="4">
            Removing a line takes its button too, so the focus goes to the
            title, unless it has gone somewhere else by then.
          </Paragraph>
          <Input label="Add a line" />
          {notes.map(note => (
            <Box key={note} mb="3">
              <Paragraph mb="2">{note}</Paragraph>
              <Buttons>
                <Button onClick={() => remove(note)}>Remove {note}</Button>
                <Button onClick={() => setTimeout(remove, 1000, note)}>
                  Remove {note} in a second
                </Button>
              </Buttons>
            </Box>
          ))}
        </Container>
      </Section>
    </main>
  );
}
