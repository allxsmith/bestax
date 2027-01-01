import Bracket from '../../templates/_blocks/bracket/preview/App';
import Fixtures from '../../templates/_blocks/fixtures/preview/App';
import Scoreboard from '../../templates/_blocks/scoreboard/preview/App';
import Standings from '../../templates/_blocks/standings/preview/App';
import TeamHeader from '../../templates/_blocks/team-header/preview/App';
import LeagueKit from '../../templates/_blocks/league-kit/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsSports', group: 'Patterns', page: 'Sports', sets: [],
  screens: [
    screen("Bracket", () => <Bracket />),
    screen("Fixtures", () => <Fixtures />),
    screen("Scoreboard", () => <Scoreboard />),
    screen("Standings", () => <Standings />),
    screen("Team header", () => <TeamHeader />),
    screen("League kit", () => <LeagueKit />),
  ],
});
