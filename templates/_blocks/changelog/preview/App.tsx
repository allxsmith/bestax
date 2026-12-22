import { Container, Paragraph, Section, Title } from '@allxsmith/bestax-bulma';
import { Changelog, type Release } from './blocks/changelog';

const RELEASES: Release[] = [
  {
    version: '3.2',
    date: '2026-12-08',
    title: 'The light meter',
    text: 'Hold your phone where a plant will sit, and read the light there.',
    children: <Paragraph>Update from your phone’s app store.</Paragraph>,
    changes: [
      { kind: 'new', text: 'A light meter, on any phone with a camera.' },
      {
        kind: 'improved',
        text: 'Reminders now move by a day when the soil was still damp the last time you checked.',
      },
      { kind: 'fixed', text: 'Widgets no longer show yesterday’s list.' },
    ],
  },
  {
    version: '3.1',
    date: '2026-10-27',
    title: 'Away mode',
    changes: [{ kind: 'new', text: 'A care sheet for whoever is watering.' }],
  },
];

export default function App() {
  return (
    <Section>
      <Container>
        <Title as="h1">What’s new</Title>
        <Changelog releases={RELEASES} />
      </Container>
    </Section>
  );
}
