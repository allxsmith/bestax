/** Four incidents at Skelderby Ferries, all made up. */
import type { Incident, IncidentStore } from '../incidents.ts';

const INCIDENTS: Incident[] = [
  {
    id: 'I-31',
    day: '2027-04-09',
    title: 'Passes stopped scanning at two harbors',
    called: 'the morning the passes stopped',
    lastedBecause: 'the right list kept changing back to the wrong one',
    moments: [
      {
        at: '07:42',
        kind: 'began',
        team: 'ports',
        begins: 'unnoticed',
        responders:
          'Gates at Saltby turn away good passes. Skelder Point does the same a minute later.',
      },
      {
        at: '07:49',
        kind: 'learned',
        team: 'ports',
        begins: 'why',
        responders:
          'Harbor staff call it in. Both harbors, every gate, every pass.',
      },
      {
        at: '07:58',
        kind: 'tried',
        team: 'ports',
        responders: 'Restarted two gates. They come back and still say no.',
        leaders:
          'Passes aren’t scanning at two of our four harbors. Restarting the gates didn’t help.',
      },
      {
        at: '08:04',
        kind: 'worked',
        team: 'ports',
        responders:
          'Staff check passes by hand from a printed list. Slow, and it works.',
        leaders: 'People are boarding, slowly. The 8:00 will leave late.',
        customers:
          'Our gates aren’t reading passes at Saltby and Skelder Point. Staff are checking them by hand, and your pass is still good.',
      },
      {
        at: '08:21',
        kind: 'learned',
        team: 'platform',
        responders:
          'The gates’ list holds 12 test passes. It should hold today’s 1,840.',
        leaders:
          'We know what’s wrong: the gates have the wrong list. We don’t know why yet.',
      },
      {
        at: '08:33',
        kind: 'tried',
        team: 'platform',
        responders:
          'Loaded today’s list again. The gates open, and four minutes later it’s gone.',
        leaders: 'The first fix didn’t hold. Hand checks go on.',
      },
      {
        at: '08:40',
        kind: 'told',
        team: 'booking',
        responders: 'Second notice goes up on the site and the port screens.',
        customers:
          'The 8:00 left at 8:25. The 8:30 will leave at about 8:45. Please have your pass and a photo ID ready.',
      },
      {
        at: '08:46',
        kind: 'learned',
        team: 'platform',
        begins: 'stopping',
        responders:
          'The gate test server copies its own list over the real one every four minutes. It shares the gate network (F-119).',
        leaders: 'Our own test server did this. Nobody broke in.',
      },
      {
        at: '08:52',
        kind: 'worked',
        team: 'platform',
        begins: 'restarting',
        responders:
          'Turned off the test server’s copying. The real list stays put.',
      },
      {
        at: '09:01',
        kind: 'worked',
        team: 'ports',
        responders:
          'Today’s list loaded again. Saltby’s gates open, and keep opening.',
        leaders: 'Saltby is back to normal.',
        customers:
          'Gates are working again at Saltby. Skelder Point will follow shortly.',
      },
      {
        at: '09:14',
        kind: 'worked',
        team: 'ports',
        responders: 'Skelder Point’s gates open.',
        leaders: 'Both harbors are back to normal.',
        customers: 'Gates are working at every harbor. Thank you for waiting.',
      },
      {
        at: '09:26',
        kind: 'told',
        team: 'platform',
        responders: 'Three list checks in a row are right. Closed.',
        leaders: 'It’s over. Two sailings left late and nobody missed a boat.',
      },
    ],
    startNote:
      'The start is when the gates first turned a good pass away. We only know that because the gates keep a list. Nobody was looking at it.',
    partNotes: {
      unnoticed: 'Staff noticed before anything we run did.',
      why: 'The list looked right each time it was loaded, and then it changed.',
      stopping: 'One setting, once we knew which.',
      restarting: 'One harbor at a time, then watching it hold.',
    },
    standing: {
      at: '08:38',
      headline: 'We know what’s wrong, and not yet why',
      known: [
        'Every gate at Saltby and Skelder Point turns away good passes.',
        'The gates hold a list of 12 test passes, where today’s has 1,840.',
        'Loading the right list works for four minutes.',
      ],
      unknown: [
        'What puts the wrong list back.',
        'Whether somebody outside is doing it.',
      ],
      crew: [
        {
          role: 'Running it',
          name: 'Benedikt Rowe',
          team: 'platform',
          does: 'Decides what’s next. Doesn’t touch the keyboard',
        },
        {
          role: 'At the gates',
          name: 'Solveig Tarn',
          team: 'ports',
          does: 'Six staff at two harbors, checking by hand',
        },
        {
          role: 'On the list',
          name: 'Casey Miller',
          team: 'platform',
          does: 'Finding out why it won’t stay loaded',
        },
        {
          role: 'Telling people',
          name: 'Marguerite Vosper',
          team: 'booking',
          does: 'Next notice due at 8:40 AM',
        },
      ],
      next: [
        {
          team: 'platform',
          does: 'Find what writes to the list every four minutes',
        },
        {
          team: 'ports',
          does: 'Keep checking by hand, and hold the 8:30 for anyone in line',
        },
        { team: 'booking', does: 'Put up the second notice at 8:40 AM' },
      ],
    },
    changes: [
      {
        what: 'Turn off the gate test server',
        team: 'ports',
        finding: 'F-119',
      },
      {
        what: 'Ask a person before the gates’ list shrinks by more than half',
        team: 'ports',
        due: '2027-04-23',
      },
      {
        what: 'Raise an alert when a gate turns away five passes in a row',
        team: 'platform',
        due: '2027-05-07',
      },
      {
        what: 'Print the day’s list at every harbor each morning',
        team: 'ports',
        isDone: true,
      },
    ],
    late: [
      { due: '08:00', left: '08:25' },
      { due: '08:30', left: '08:45' },
    ],
    checkedByHand: 312,
    missedBoat: 0,
    uncounted:
      'People who saw the line and went home aren’t counted. We don’t know how many there were.',
    tellsCustomers: 'booking',
  },
  {
    id: 'I-30',
    day: '2027-03-29',
    title: 'Payments’ log disk filled up',
    called: 'the full log disk',
    lastedBecause: 'the old lines took a while to clear',
    minutes: 38,
    team: 'payments',
    happened:
      'Card payments slowed down, and then the log had no room for another line.',
    why: 'Each failed search was writing a whole record into the log.',
    fixed: 'Cleared the old lines and gave the disk more room.',
    finding: 'F-133',
  },
  {
    id: 'I-29',
    day: '2027-03-17',
    title: 'Door badge log stopped',
    called: 'the door badge log',
    lastedBecause: 'it stopped at night, when nobody was there to notice',
    minutes: 190,
    team: 'platform',
    happened:
      'The log of who goes through the harbor office doors ended in the middle of the night. The doors kept working.',
    why: 'The badge reader dropped off the network, and nothing said so.',
    fixed: 'Plugged the reader back in once the morning shift saw the gap.',
    finding: 'F-134',
  },
  {
    id: 'I-28',
    day: '2027-02-21',
    title: 'Timetable showed Saturday on a Sunday',
    called: 'the wrong timetable',
    lastedBecause: 'it took a while to find every screen that still had it',
    minutes: 71,
    team: 'booking',
    happened:
      'The site and the port screens showed Saturday’s sailings. Sunday has fewer.',
    why: 'Saturday’s timetable was copied for a special sailing and never given its own day.',
    fixed: 'Put Sunday’s back and loaded each screen again.',
  },
];

export const mockIncidentStore: IncidentStore = {
  incidents: async () => INCIDENTS,
};
