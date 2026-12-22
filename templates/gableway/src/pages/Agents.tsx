import { useState } from 'react';
import {
  Button,
  Cell,
  Container,
  EmptyState,
  Flex,
  Grid,
  Icon,
  Input,
  Section,
  Select,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { AgentCard } from '../composites/AgentCard';
import { PageHead } from '../composites/PageHead';
import { AGENTS, LANGUAGES } from '../data/agents';
import { HOODS, SITE } from '../data/homes';

/** Everyone at the brokerage, by name, by neighborhood and by language. */
export function Agents() {
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [language, setLanguage] = useState('');
  const found = AGENTS.filter(
    agent =>
      agent.name.toLowerCase().includes(name.trim().toLowerCase()) &&
      (!area ||
        agent.areas.includes(area) ||
        agent.areas.includes('Every neighborhood')) &&
      (!language || agent.languages.includes(language))
  );
  return (
    <>
      <PageHead
        title="Our agents"
        text="They live in Sablewater and know its streets."
      >
        <Flex flexWrap="wrap" columnGap="1">
          <Input
            aria-label="Search by name"
            iconLeftName="magnifying-glass"
            placeholder="Search by name"
            value={name}
            onChange={event => setName(event.target.value)}
          />
          <Select
            aria-label="Neighborhood"
            value={area}
            onChange={event => setArea(event.target.value)}
          >
            <option value="">Any neighborhood</option>
            {HOODS.map(hood => (
              <option key={hood.name}>{hood.name}</option>
            ))}
          </Select>
          <Select
            aria-label="Language"
            value={language}
            onChange={event => setLanguage(event.target.value)}
          >
            <option value="">Any language</option>
            {LANGUAGES.map(each => (
              <option key={each}>{each}</option>
            ))}
          </Select>
        </Flex>
      </PageHead>
      <Section>
        <Container>
          <div role="status">
            {found.length === 0 && (
              <EmptyState
                icon={<Icon name="user-large-slash" size="large" />}
                title="Nobody matches all of that"
                description="Try a different neighborhood or language."
              >
                <Button
                  onClick={() => {
                    setName('');
                    setArea('');
                    setLanguage('');
                  }}
                >
                  <Icon name="xmark" />
                  <span>Show everyone</span>
                </Button>
              </EmptyState>
            )}
          </div>
          <Grid minCol={11} gap="3">
            {found.map(agent => (
              <Cell key={agent.id}>
                <AgentCard agent={agent} headingLevel="h2" />
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
      <Section pt="0">
        <Container>
          <CallToAction
            icon="handshake"
            title="Know Sablewater as well as we do?"
            text="We are looking for an agent for Ridgeview. Tell us about yourself."
            actions={
              <Button
                as="a"
                href={`mailto:${SITE.email}`}
                color="white"
                size="medium"
              >
                <Icon name="envelope" />
                <span>Write to us</span>
              </Button>
            }
          />
        </Container>
      </Section>
    </>
  );
}
