import Article from '../../templates/_blocks/article/preview/App';
import PostList from '../../templates/_blocks/post-list/preview/App';
import DocParts from '../../templates/_blocks/doc-parts/preview/App';
import CodeHighlight from '../../templates/_blocks/code-highlight/preview/App';
import DocList from '../../templates/_blocks/doc-list/preview/App';
import Changelog from '../../templates/_blocks/changelog/preview/App';
import AudioPlayer from '../../templates/_blocks/audio-player/preview/App';
import Menu from '../../templates/_blocks/menu/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsArticles', group: 'Patterns', page: 'Articles and docs', sets: [],
  screens: [
    screen("Article", () => <Article />),
    screen("Post list", () => <PostList />),
    screen("Doc parts", () => <DocParts />),
    screen("Code highlight", () => <CodeHighlight />),
    screen("Document list", () => <DocList />),
    screen("Changelog", () => <Changelog />),
    screen("Audio player", () => <AudioPlayer />),
    screen("Menu", () => <Menu />),
  ],
});
