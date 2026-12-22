import type { ReactNode } from 'react';
import {
  Box,
  Column,
  Columns,
  Container,
  Flex,
  Link,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  FormChips,
  LeagueProvider,
  TeamMark,
  TeamName,
  type LeagueTeam,
  type TeamTone,
} from './blocks/league-kit';

const TONES: TeamTone[] = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'dark',
  'primary-soft',
  'link-soft',
  'info-soft',
  'success-soft',
  'warning-soft',
  'danger-soft',
];

const DADS: LeagueTeam = {
  id: 'bag-dads',
  name: 'Bag Dads',
  short: 'BD',
  tone: 'primary',
};
const HERONS: LeagueTeam = {
  id: 'herons',
  name: 'Kettle Bend Herons',
  short: 'KB',
  tone: 'info',
};

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box>
      <Title as="h2" textSize="6">
        {title}
      </Title>
      {children}
    </Box>
  );
}

// The kit on its own: a mark in every tone and size, as a patch and as a
// disc, a team's name as plain words and as a link, and the result chips.
export default function App() {
  return (
    <Section>
      <Container>
        <Columns isMultiline>
          <Column sizeDesktop="half">
            <Panel title="Patches">
              <Flex gap="2" flexWrap="wrap" alignItems="center">
                {TONES.map(tone => (
                  <TeamMark key={tone} team={{ short: 'BD', tone }} />
                ))}
              </Flex>
              <Flex gap="3" flexWrap="wrap" alignItems="center" mt="4">
                {(['small', 'normal', 'large', 'huge'] as const).map(size => (
                  <TeamMark key={size} team={DADS} size={size} />
                ))}
                <TeamMark team={DADS} size="large" isFaded />
              </Flex>
            </Panel>
            <Panel title="A team's name">
              <Flex flexDirection="column" gap="3" alignItems="flex-start">
                <TeamName team={DADS} sub="Dana Whitlock & Marcus Bell" />
                <TeamName team={DADS} isStrong={false} />
                <TeamName team={DADS} isMuted />
              </Flex>
              <Box mt="4" mb="0" p="3" style={{ width: '11rem' }}>
                <TeamName
                  team={DADS}
                  sub="Dana Whitlock & Marcus Bell"
                  isClipped
                />
              </Box>
            </Panel>
          </Column>
          <Column sizeDesktop="half">
            <LeagueProvider
              shape="disc"
              renderTeam={(team, name) => (
                <Link href={`#${team.id}`}>{name}</Link>
              )}
            >
              <Panel title="Discs">
                <Flex gap="2" flexWrap="wrap" alignItems="center">
                  {TONES.map(tone => (
                    <TeamMark key={tone} team={{ short: 'KB', tone }} />
                  ))}
                </Flex>
                <Flex gap="3" flexWrap="wrap" alignItems="center" mt="4">
                  {(['small', 'normal', 'large', 'huge'] as const).map(size => (
                    <TeamMark key={size} team={HERONS} size={size} />
                  ))}
                </Flex>
              </Panel>
              <Panel title="A name that links">
                <TeamName team={HERONS} size="normal" sub="Home: Kettle Bend" />
              </Panel>
            </LeagueProvider>
            <Panel title="Last results">
              <Flex flexDirection="column" gap="3" alignItems="flex-start">
                <FormChips form="WLWWW" />
                <FormChips form={['L', 'T', 'W']} label="Last three" />
                <FormChips form="" label="Before the first game" />
              </Flex>
            </Panel>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
