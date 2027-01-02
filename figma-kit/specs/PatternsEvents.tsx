import EventList from '../../templates/_blocks/event-list/preview/App';
import MonthCalendar from '../../templates/_blocks/month-calendar/preview/App';
import Timetable from '../../templates/_blocks/timetable/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsEvents', group: 'Patterns', page: 'Events and schedules', sets: [],
  screens: [
    screen("Event list", () => <EventList />),
    screen("Month calendar", () => <MonthCalendar />),
    screen("Timetable", () => <Timetable />, { act: h => h.querySelector('th.is-current .tag')?.setAttribute('data-kit-raw', '') }) /* its color is the kit's in light and another in dark */,
  ],
});
