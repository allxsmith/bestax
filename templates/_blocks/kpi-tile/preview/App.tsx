import { useSyncExternalStore } from 'react';
import {
  Cell,
  Container,
  Grid,
  Progress,
  Section,
} from '@allxsmith/bestax-bulma';
import { KpiTile } from './blocks/kpi-tile';

// Whether the window is phone width, below Bulma's tablet breakpoint, where
// two tiles share a row and take the small figure.
const PHONE = '(max-width: 768px)';

function usePhone() {
  return useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(PHONE);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(PHONE).matches,
    () => false
  );
}

// The block on its own: tiles as a dashboard shows them, two to a row on a
// phone and three from a tablet up, one with a Live tag and one loading, and
// figures that take most of a phone's tile: a compact figure and one in
// words. The last two, each with a progress bar at its foot, share a row at
// every width, and a row's tiles are one height, with their feet on one line.
export default function App() {
  const size = usePhone() ? 'small' : undefined;
  return (
    <Section>
      <Container>
        <Grid isFixed fixedCols={2} fixedColsTablet={3} gap={4} mb="5">
          <Cell>
            <KpiTile
              size={size}
              label="Recurring revenue"
              value={48210}
              format={{
                style: 'currency',
                currency: 'USD',
                maximumFractionDigits: 0,
              }}
              locale="en-US"
              change={0.042}
              description="vs November"
              icon="sack-dollar"
            />
          </Cell>
          <Cell>
            <KpiTile
              size={size}
              label="Active workspaces"
              value={1284}
              locale="en-US"
              change={38}
              changeFormat={{ maximumFractionDigits: 0 }}
              description="this month"
              icon="building"
              color="link"
            />
          </Cell>
          <Cell>
            <KpiTile
              size={size}
              label="Churn"
              value={0.019}
              format={{ style: 'percent', maximumFractionDigits: 1 }}
              locale="en-US"
              change={-0.003}
              changeColor="success"
              description="vs November"
              icon="person-walking-arrow-right"
              color="danger"
            />
          </Cell>
          <Cell>
            <KpiTile
              size={size}
              label="Lifetime value"
              value=""
              loading
              icon="coins"
              color="info"
            />
          </Cell>
          <Cell>
            <KpiTile
              size={size}
              label="Open pipeline"
              value={10620000}
              format={{
                style: 'currency',
                currency: 'USD',
                notation: 'compact',
                maximumFractionDigits: 2,
              }}
              locale="en-US"
              change={0.081}
              description="in 212 deals"
              icon="filter"
              color="link"
            />
          </Cell>
          <Cell>
            <KpiTile
              size={size}
              label="Time to close"
              value="41 days"
              change={-0.06}
              changeColor="success"
              description="median"
              icon="clock"
              color="warning"
            />
          </Cell>
          <Cell>
            <KpiTile
              size={size}
              label="Seats in use"
              value={38}
              locale="en-US"
              description="of 50"
              icon="chair"
              color="info"
            >
              <Progress
                value={38}
                max={50}
                size="small"
                color="primary"
                aria-label="Seats in use"
                mb="0"
              />
            </KpiTile>
          </Cell>
          <Cell>
            <KpiTile
              size={size}
              label="Members online"
              value={342}
              locale="en-US"
              description="of 1,200 members"
              live
            >
              <Progress
                value={342}
                max={1200}
                size="small"
                color="success"
                aria-label="Members online"
                mb="0"
              />
            </KpiTile>
          </Cell>
        </Grid>
      </Container>
    </Section>
  );
}
