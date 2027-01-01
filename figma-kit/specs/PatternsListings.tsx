import SearchBar from '../../templates/_blocks/search-bar/preview/App';
import FilterPanel from '../../templates/_blocks/filter-panel/preview/App';
import ResultsBar from '../../templates/_blocks/results-bar/preview/App';
import ListingMap from '../../templates/_blocks/listing-map/preview/App';
import SavedItems from '../../templates/_blocks/saved-items/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsListings', group: 'Patterns', page: 'Search and listings', sets: [],
  screens: [
    screen("Search bar", () => <SearchBar />),
    screen("Filter panel", () => <FilterPanel />),
    screen("Results bar", () => <ResultsBar />),
    screen("Listing map", () => <ListingMap />),
    screen("Saved items", () => <SavedItems />),
  ],
});
