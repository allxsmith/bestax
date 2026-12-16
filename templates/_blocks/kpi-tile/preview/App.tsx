import {
  Cell,
  Container,
  Grid,
  Progress,
  Section,
} from '@allxsmith/bestax-bulma';
import { KpiTile } from './blocks/kpi-tile';

// The block on its own: four tiles as a dashboard shows them, and one
// loading.
export default function App() {
  return (
    <Section>
      <Container>
        <Grid minCol={14} gap={4} mb="5">
          <Cell>
            <KpiTile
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
              label="Members online"
              value={342}
              locale="en-US"
              description="in 211 workspaces"
              live
            />
          </Cell>
          <Cell>
            <KpiTile
              label="Lifetime value"
              value=""
              loading
              icon="coins"
              color="info"
            />
          </Cell>
        </Grid>
      </Container>
    </Section>
  );
}
