import SiteNavbar from '../../templates/_blocks/site-navbar/preview/App';
import SiteFooter from '../../templates/_blocks/site-footer/preview/App';
import SiteSearch from '../../templates/_blocks/site-search/preview/App';
import DocsSidebar from '../../templates/_blocks/docs-sidebar/preview/App';
import ColorScheme from '../../templates/_blocks/color-scheme/preview/App';
import ErrorPage from '../../templates/_blocks/error-page/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsSite', group: 'Patterns', page: 'Site navigation', sets: [],
  screens: [
    screen("Site navbar", () => <SiteNavbar />),
    screen("Site footer", () => <SiteFooter />),
    screen("Site search", () => <SiteSearch />),
    screen("Docs sidebar", () => <DocsSidebar />),
    screen("Color scheme", () => <ColorScheme />),
    screen("Error page", () => <ErrorPage />),
  ],
});
