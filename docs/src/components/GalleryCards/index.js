import { useLocation } from '@docusaurus/router';
import {
  findSidebarCategory,
  useDocsSidebar,
} from '@docusaurus/plugin-content-docs/client';
import DocCardList from '@theme/DocCardList';

/** A path without its trailing slash, which a category's own link keeps. */
const bare = path => path?.replace(/\/$/, '');

/**
 * The pages of the sidebar category this page is the index of, as Docusaurus's
 * own doc cards: each page's title and its frontmatter `description`. The
 * charts gallery's index lists its genre pages this way, so a new page needs
 * no edit to the index.
 *
 * Stock `<DocCardList />` with no items lists the current category's pages,
 * but a category with no pages yet is no category: Docusaurus turns it into a
 * plain doc in the sidebar, and DocCardList then lists that doc's siblings,
 * the index itself among them. So this lists a category only when this page
 * is its link, and renders nothing before the first page lands.
 */
export default function GalleryCards() {
  const sidebar = useDocsSidebar();
  const { pathname } = useLocation();
  const category =
    sidebar &&
    findSidebarCategory(
      sidebar.items,
      item => bare(item.href) === bare(pathname)
    );
  return category ? <DocCardList items={category.items} /> : null;
}
