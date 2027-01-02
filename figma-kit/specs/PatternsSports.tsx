import Bracket from '../../templates/_blocks/bracket/preview/App';
import Fixtures from '../../templates/_blocks/fixtures/preview/App';
import Scoreboard from '../../templates/_blocks/scoreboard/preview/App';
import Standings from '../../templates/_blocks/standings/preview/App';
import TeamHeader from '../../templates/_blocks/team-header/preview/App';
import LeagueKit from '../../templates/_blocks/league-kit/preview/App';
import { kit } from 'kit';
import { say, screen } from './_screens';
/** One evening for every example here: Thursday, December 17, in the second game of the first semifinal. The playoff night's first row has its score, as the played rows under it have. */
const tonight = (h: Element) => {
  const [live, past] = h.querySelectorAll('.league-fixtures'),
    hours = [...live.querySelectorAll('*')].filter(
      e => !e.children.length && e.textContent === '7:00 PM'
    );
  const score = (e: Element) => e.querySelector('.league-fixture-score')!,
    now = score(past).cloneNode(true) as Element;
  score(live).replaceWith(now);
  hours[1].textContent = '8:00 PM';
  const t = document.createTreeWalker(now, NodeFilter.SHOW_TEXT);
  while (t.nextNode()) {
    const c = t.currentNode as Text;
    c.data = c.data
      .replace(/^2$/, '1')
      .replace('2 – 0', '1 – 0')
      .replace('Final', 'Live')
      .replace('Sack Attack', 'Woodchucks');
  }
};
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsSports',
  group: 'Patterns',
  page: 'Sports',
  sets: [],
  screens: [
    screen('Bracket', () => <Bracket />, {
      act: say({
        'The Lucky Kernels of Clovermead County': 'The Lucky Kernels',
        'Thursday, December 17 · 7:00 PM':
          'Thursday, December 17, from 7:00 PM',
        'Boards 3 & 4 · 7:00 PM': 'Boards 3 & 4 · 8:00 PM',
        'Thursday, December 17 · 8:30 PM': 'Thursday, December 17',
        'Boards 1 & 2 · 8:30 PM': 'Boards 1 & 2 · 9:00 PM',
        'Crowned Thursday night, about 9:30.': 'Crowned tonight, about 10:00.',
        'Saturday, November 28, 2:00 PM · Sheet B · OT':
          '2:00 PM · Sheet B · OT',
        'One match for it all': 'Spring league opener',
        Decider: 'Opening match',
      }),
    }),
    screen('Fixtures', () => <Fixtures />, {
      act: say(
        {
          Tomorrow: 'Tonight',
          '8:30 PM': '9:00 PM',
          'Corn Fed': 'The Lucky Kernels',
          CF: 'LK',
          'Played Sunday, Dec 13, after a snow delay':
            'Played Sunday, Dec 13, ahead of the snow',
          'This weekend': 'Saturday, December 19',
          '9:00 AM': '1:00 PM',
          at: 'vs',
        },
        tonight
      ),
    }),
    screen('Scoreboard', () => <Scoreboard />, {
      act: say({
        'Visitors · 10–2–2': 'Visitors · 9–2–1',
        'Home · 9–3–2': 'Home · 8–3–1',
        'Tomorrow, 7:00 PM': 'Tonight, 8:00 PM',
      }),
    }),
    screen('Standings', () => <Standings />, {
      act: say({
        'Larchmere Otters': 'Silverpine Moose',
        LO: 'SP',
        'Pinecastle Lanterns': 'Rimeford Owls',
        PL: 'RF',
        'Saddleford Comets': 'Cedar Notch Foxes',
        SC: 'CN',
        'From fifth place': 'Millwheel Division, places 5 and 6',
        'Before the first night': 'Spring league',
      }),
    }),
    screen('Team header', () => <TeamHeader />, {
      act: say({
        '10–2–2 · 22 pts': '9–2–1 · 19 pts',
        'Thursday, 7:00 PM': 'Tonight, 7:00 PM',
      }),
    }),
    screen('League kit', () => <LeagueKit />),
  ],
});
