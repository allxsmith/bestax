import { useState } from 'react';
import {
  Box,
  Button,
  Buttons,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { saveFile } from './blocks/file-save';

// The block on its own: a button for each sort of file the templates save,
// and a line saying which one went.
const FILES = [
  {
    label: 'Save a CSV',
    name: 'orders.csv',
    type: 'text/csv',
    data: 'Order,Total\r\nA-1001,42.00\r\nA-1002,17.50\r\n',
  },
  {
    label: 'Save a text file',
    name: 'notes.txt',
    type: 'text/plain',
    data: 'Each line is a note.\nThis is the second.\n',
  },
  {
    label: 'Save a calendar file',
    name: 'visit.ics',
    type: 'text/calendar',
    data: [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//bestax//file-save//EN',
      'BEGIN:VEVENT',
      'UID:visit-1@file-save.example',
      'DTSTAMP:20261220T090000Z',
      'DTSTART:20261221T150000Z',
      'DTEND:20261221T153000Z',
      'SUMMARY:A visit',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n'),
  },
];

export default function App() {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <Section>
      <Container>
        <Box>
          <Title as="h1" textSize="4">
            File save
          </Title>
          <Paragraph mb="4">
            Each button hands you a file the page made, through a link it
            clicks.
          </Paragraph>
          <Buttons>
            {FILES.map(file => (
              <Button
                key={file.name}
                onClick={() => {
                  saveFile(file.name, file.data, file.type);
                  setSaved(file.name);
                }}
              >
                {file.label}
              </Button>
            ))}
          </Buttons>
          <Paragraph role="status" textColor="grey">
            {saved ? `Saved ${saved}.` : 'Nothing saved yet.'}
          </Paragraph>
        </Box>
      </Container>
    </Section>
  );
}
