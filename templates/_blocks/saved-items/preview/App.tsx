import { useState } from 'react';
import {
  Box,
  Button,
  Container,
  Flex,
  Paragraph,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  SaveToggle,
  SavedCount,
  SavedSearches,
  createBrowserStore,
  useSaved,
  type SavedSearch,
} from './blocks/saved-items';

const JOBS = ['Senior product designer', 'Brand designer', 'UX researcher'];

const store = createBrowserStore('saved-items-preview', [JOBS[0]]);

// The block on its own: three listings with their save buttons, the count
// a navbar shows, and two saved searches.
export default function App() {
  const saved = useSaved(store);
  const [searches, setSearches] = useState<SavedSearch[]>([
    {
      id: 'designer',
      title: 'Designer near Sablewater',
      detail: 'Hybrid or on site · $90k or more · 38 jobs',
      alerts: true,
    },
    {
      id: 'remote',
      title: 'Remote research',
      detail: 'Full time · 6 jobs',
      alerts: false,
    },
  ]);
  return (
    <Section>
      <Container>
        <Flex justifyContent="space-between" alignItems="center" mb="4">
          <Title as="h1" textSize="4" mb="0">
            Saved items
          </Title>
          <SavedCount
            count={saved.count}
            label="Saved jobs"
            href="#saved"
            icon="bookmark"
            onNavigate={() => document.getElementById('saved')?.focus()}
          />
        </Flex>
        <div id="jobs">
          {JOBS.map(job => (
            <Box key={job}>
              <Flex justifyContent="space-between" alignItems="center">
                <Strong>{job}</Strong>
                <SaveToggle
                  name={job}
                  icon="bookmark"
                  saved={saved.has(job)}
                  onToggle={() => saved.toggle(job)}
                />
              </Flex>
            </Box>
          ))}
        </div>
        <Paragraph id="saved" tabIndex={-1} role="status" mb="5">
          {saved.count} saved.{' '}
          <Button size="small" onClick={saved.clear}>
            Clear them
          </Button>
        </Paragraph>
        <Title as="h2" id="searches" tabIndex={-1} textSize="5">
          Saved searches
        </Title>
        <SavedSearches
          searches={searches}
          hrefFor={() => '#jobs'}
          onAlertsChange={(id, alerts) =>
            setSearches(all =>
              all.map(search =>
                search.id === id ? { ...search, alerts } : search
              )
            )
          }
          onRemove={id => {
            setSearches(all => all.filter(search => search.id !== id));
            // The last one leaves no other button to go to.
            if (searches.length === 1) {
              document.getElementById('searches')?.focus();
            }
          }}
        />
      </Container>
    </Section>
  );
}
