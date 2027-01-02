import Article from '../../templates/_blocks/article/preview/App';
import PostList from '../../templates/_blocks/post-list/preview/App';
import DocParts from '../../templates/_blocks/doc-parts/preview/App';
import CodeHighlight from '../../templates/_blocks/code-highlight/preview/App';
import DocList from '../../templates/_blocks/doc-list/preview/App';
import Changelog from '../../templates/_blocks/changelog/preview/App';
import AudioPlayer from '../../templates/_blocks/audio-player/preview/App';
import Menu from '../../templates/_blocks/menu/preview/App';
import { kit } from 'kit';
import { picture, say, screen } from './_screens';
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsArticles',
  group: 'Patterns',
  page: 'Articles and docs',
  sets: [],
  screens: [
    screen('Article', () => <Article />, {
      act: say(
        {
          'Sallow Quay at low water. A cover is whatever the page gives it, such as a scene.':
            'The last ferry of the day, halfway to Sallow Quay.',
        },
        h =>
          picture(
            h.querySelector('.fa-anchor')!.closest('.box'),
            'ferry-crossing',
            'A small ferry crossing the harbor between two piers',
            'width:100%;height:432px;object-fit:cover'
          )
      ),
    }),
    screen('Post list', () => <PostList />, {
      act: async h => {
        const c = [...h.querySelectorAll('.tint-cover')];
        await picture(c[0], 'creek-grove', 'A footbridge over a creek');
        await picture(c[1], 'rain-garden', 'A sprout in a pot on a windowsill');
        await picture(c[3], 'reading-room', 'The reading room at night');
      },
    }),
    screen('Doc parts', () => <DocParts />),
    screen('Code highlight', () => <CodeHighlight />, {
      act: say({
        'Code highlight': 'How the order service counts a day',
        'helper.txt': 'retention.txt',
        extend: 'plain',
        'extend me': 'keep orders for 90 days',
        'report.cob': 'totals.cob',
        'DISPLAY "HELLO".': 'DISPLAY "ORDERS TODAY: " ORDER-COUNT.',
      }),
    }),
    screen('Document list', () => <DocList />, {
      act: say({
        'Annual_General_Meeting_Minutes_2026-12-01_final_for_the_committee.pdf':
          'Annual meeting, December 1, with the committee’s notes',
      }),
    }),
    screen('Changelog', () => <Changelog />),
    screen('Audio player', () => <AudioPlayer />),
    screen('Menu', () => <Menu />),
  ],
});
