import {
  FloatButtons,
  FloatButton,
  Badge,
  Title,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const Page = ({ children, title, text }: any) => (
  <div
    data-kit-name="page"
    style={{
      position: 'relative',
      transform: 'translate(0)',
      height: 320,
      overflow: 'hidden',
      borderRadius: 8,
      background: 'var(--bulma-scheme-main-bis)',
      padding: 24,
    }}
  >
    <Title as="h3" size="5">
      {title}
    </Title>
    <Paragraph>{text}</Paragraph>
    {children}
  </div>
);
const stack = (el: Element) =>
  el.matches('.float-buttons') ? el : el.querySelector('.float-buttons');
export default kit({
  name: 'FloatButtons',
  group: 'Components',
  sets: [
    {
      name: 'Components/FloatButtons',
      of: FloatButtons,
      description:
        'Several float buttons stacked in one corner, so none covers another.',
      axes: {
        position: ['bottom-right', 'bottom-left', 'top-right', 'top-left'],
        showLabels: ['false', 'true'],
      },
      cols: 'position',
      // static, so the stack sits in the flow of its frame and not in a corner of the screen
      render: v => (
        <div data-kit-name="FloatButtons" style={{ display: 'inline-block' }}>
          <FloatButtons
            position={v.position as 'bottom-right'}
            showLabels={v.showLabels === 'true'}
            style={{ position: 'static', maxWidth: 'none' }}
          >
            <FloatButton aria-label="Help" icon="question" />
            <FloatButton aria-label="Inbox" icon="inbox" />
            <FloatButton aria-label="New message" icon="pen" color="primary" />
          </FloatButtons>
        </div>
      ),
      slots: { children: stack },
    },
  ],
  examples: [
    {
      title: 'Help, an inbox and the main action',
      note: 'The main action goes last, nearest the corner.',
      render: () => (
        <Page
          title="Team board"
          text="Nine tasks are in progress. Two of them are waiting for a review."
        >
          <FloatButtons>
            <FloatButton aria-label="Help" icon="question" />
            <Badge content={3} overlap="circle" color="danger">
              <FloatButton aria-label="Inbox, 3 unread" icon="inbox" />
            </Badge>
            <FloatButton aria-label="New task" icon="plus" color="primary" />
          </FloatButtons>
        </Page>
      ),
    },
    {
      title: 'With names, for touch screens',
      render: () => (
        <Page
          title="Recipes"
          text="Forty recipes, sorted by the time they take."
        >
          <FloatButtons position="bottom-left" showLabels>
            <FloatButton aria-label="Filter" icon="filter" />
            <FloatButton
              aria-label="Add a recipe"
              icon="plus"
              color="success"
            />
          </FloatButtons>
        </Page>
      ),
    },
  ],
  docs: {
    summary: 'Stacks several float buttons in one corner of the screen.',
    anatomy: [
      [
        'stack',
        'A column of float buttons, 12px apart, lined up on the side of its corner.',
      ],
      [
        'buttons',
        'FloatButton instances in the `children` slot: plain ones, a speed dial or a back to top button. A Badge can wrap any of them.',
      ],
    ],
    usage: [
      'Put the stack 24px from both edges of the screen. `position` sets the corner.',
      'Turn on `showLabels` for touch screens, where tooltips never show.',
      'Put a back to top button first, so the others keep their place while it is hidden.',
    ],
    dos: [
      'Keep a stack to two or three buttons.',
      'Give only one button a strong color.',
    ],
    donts: [
      "Don't put two stacks on one screen.",
      "Don't float buttons that belong in a toolbar.",
    ],
    states: ['The stack has no states of its own. Each button has its own.'],
    a11y: [
      'The buttons are read, and reached with Tab, from top to bottom.',
      'The stack has no role. Each button keeps its own name.',
      'The gaps between the buttons let clicks through to the page.',
      'A tall stack can cover focused content, so the page needs scroll padding at least as tall as the stack.',
    ],
    props: ['position', 'showLabels', 'children', 'portal'],
  },
});
