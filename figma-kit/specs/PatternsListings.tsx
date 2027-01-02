import SearchBar from '../../templates/_blocks/search-bar/preview/App';
import FilterPanel from '../../templates/_blocks/filter-panel/preview/App';
import ResultsBar from '../../templates/_blocks/results-bar/preview/App';
import ListingMap from '../../templates/_blocks/listing-map/preview/App';
import SavedItems from '../../templates/_blocks/saved-items/preview/App';
import { kit } from 'kit';
import { say, screen } from './_screens';
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsListings',
  group: 'Patterns',
  page: 'Search and listings',
  sets: [],
  screens: [
    screen('Search bar', () => <SearchBar />, {
      act: say({
        'Search bar': 'Find work near you',
        'A band over results': 'Results',
        'Searched for: nothing yet': '38 jobs near Sablewater',
      }),
    }),
    screen('Filter panel', () => <FilterPanel />, {
      act: say({
        'Filter panel': 'Sablewater listings',
        'A column beside the results': 'Jobs',
        'A bar over them': 'Homes',
        $180k: '$1,800 a month',
        $260k: '$2,600 a month',
      }),
    }),
    screen('Results bar', () => <ResultsBar />, {
      act: say({
        'Results bar': 'Jobs',
        'Over a filtered grid': 'Projects',
        ' projects in motion': ' motion projects',
      }),
    }),
    screen('Listing map', () => <ListingMap />, {
      act: say({ 'Listing map': 'Homes in Sablewater' }),
    }),
    screen('Saved items', () => <SavedItems />, {
      css: '#jobs{margin-bottom:1.5rem}',
      act: say({ 'Saved items': 'Your saved jobs' }),
    }),
  ],
});
