// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-42604
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/EventCalendar.tsx
// component=EventCalendar
// From specs/EventCalendar.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const loading = instance.getBoolean('loading');

export default {
  example: code(
    jsx('EventCalendar', {
      minTime: '08:00',
      maxTime: '18:00',
      defaultView: instance.getEnum('view', {
        month: undefined,
        week: 'week',
        day: 'day',
      }),
      events: raw('events'),
      loading,
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'EventCalendar')],
  id: 'Components/EventCalendar',
  metadata: { nestable: true },
};
