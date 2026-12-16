import { useState } from 'react';
import {
  Button,
  Container,
  Icon,
  Section,
  Span,
} from '@allxsmith/bestax-bulma';
import { PeriodBar } from './blocks/period-bar';

const REGIONS = [
  { value: 'all', label: 'All regions' },
  { value: 'north', label: 'North' },
  { value: 'south', label: 'South' },
];

const TEAMS = [
  { value: 'all', label: 'Every team' },
  { value: 'new', label: 'New business' },
  { value: 'accounts', label: 'Accounts' },
];

// The block on its own: a dashboard's heading with its period, two filters
// and Export. On a phone the filters fold into one button.
export default function App() {
  const [period, setPeriod] = useState('quarter');
  const [region, setRegion] = useState('all');
  const [team, setTeam] = useState('all');
  return (
    <Section>
      <Container>
        <PeriodBar
          range="Q4 · Oct 1 – Dec 31"
          rangeTag="Week 11 of 13"
          title="Sales"
          description="Every figure below follows the period and filters here."
          periods={[
            { value: 'month', label: 'Month' },
            { value: 'quarter', label: 'Quarter' },
            { value: 'year', label: 'Year' },
          ]}
          period={period}
          onPeriodChange={setPeriod}
          filters={[
            {
              id: 'region',
              label: 'Region',
              icon: 'map-location-dot',
              value: region,
              defaultValue: 'all',
              options: REGIONS,
              onChange: setRegion,
            },
            {
              id: 'team',
              label: 'Team',
              icon: 'users',
              value: team,
              defaultValue: 'all',
              options: TEAMS,
              onChange: setTeam,
            },
          ]}
          onReset={() => {
            setRegion('all');
            setTeam('all');
          }}
          actions={
            <Button>
              <Icon name="download" />
              <Span>Export</Span>
            </Button>
          }
        />
      </Container>
    </Section>
  );
}
