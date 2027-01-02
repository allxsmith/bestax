import EventList from '../../templates/_blocks/event-list/preview/App';
import MonthCalendar from '../../templates/_blocks/month-calendar/preview/App';
import Timetable from '../../templates/_blocks/timetable/preview/App';
import { kit } from 'kit';
import { say, screen } from './_screens';
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsEvents',
  group: 'Patterns',
  page: 'Events and schedules',
  sets: [],
  screens: [
    screen('Event list', () => <EventList />, {
      act: say({ Rows: 'Coming up at the guild', Cards: 'Pick your day' }),
    }),
    screen('Month calendar', () => <MonthCalendar />),
    screen('Timetable', () => <Timetable />, {
      act: say(
        {
          Timetable: 'Schedules',
          'By room': "Thursday's talks",
          'By day, ruled': "This week's lessons",
          'With nothing in it': "Saturday's classes",
        },
        h =>
          h
            .querySelector('th.is-current .tag')
            ?.setAttribute('data-kit-raw', '')
      ),
      css: '.table.timetable td.timetable-cell:not(.is-fill){padding:0}.timetable-cell:not(.is-fill)>.timetable-stack{padding:.375rem}',
    }) /* the tag's color is the kit's in light and another in dark; a cell's own padding would make it wider than an empty one in Figma */,
  ],
});
