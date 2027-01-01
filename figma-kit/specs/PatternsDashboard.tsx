import AppShell from '../../templates/_blocks/app-shell/preview/App';
import DashboardFrame from '../../templates/_blocks/dashboard-frame/preview/App';
import DashboardShell from '../../templates/_blocks/dashboard-shell/preview/App';
import DashboardPanels from '../../templates/_blocks/dashboard-panels/preview/App';
import KpiTile from '../../templates/_blocks/kpi-tile/preview/App';
import ChartPanel from '../../templates/_blocks/chart-panel/preview/App';
import SectionBox from '../../templates/_blocks/section-box/preview/App';
import DataTablePanel from '../../templates/_blocks/data-table-panel/preview/App';
import PeriodBar from '../../templates/_blocks/period-bar/preview/App';
import ActivityFeed from '../../templates/_blocks/activity-feed/preview/App';
import Leaderboard from '../../templates/_blocks/leaderboard/preview/App';
import Board from '../../templates/_blocks/board/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsDashboard', group: 'Patterns', page: 'Dashboards and apps', sets: [],
  screens: [
    screen("App shell", () => <AppShell />),
    screen("Dashboard frame", () => <DashboardFrame />),
    screen("Dashboard shell", () => <DashboardShell />),
    screen("Dashboard panels", () => <DashboardPanels />),
    screen("KPI tile", () => <KpiTile />),
    screen("Chart panel", () => <ChartPanel />),
    screen("Section box", () => <SectionBox />),
    screen("Data table panel", () => <DataTablePanel />),
    screen("Period bar", () => <PeriodBar />),
    screen("Activity feed", () => <ActivityFeed />),
    screen("Leaderboard", () => <Leaderboard />),
    screen("Board", () => <Board />),
  ],
});
