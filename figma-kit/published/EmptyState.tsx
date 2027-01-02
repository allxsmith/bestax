import { EmptyState, Button, Card, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
export default kit({
  name: 'EmptyState',
  group: 'Components',
  sets: [
    {
      name: 'Components/EmptyState',
      code: (_v, p) => ({
        children: p.on('hasActions') && (
          <EmptyState.Actions>{p.slot('actions')}</EmptyState.Actions>
        ),
      }),
      of: EmptyState,
      description:
        'The block an app shows where content would be: an empty list, a search with no results or a first-run screen.',
      axes: {
        align: ['center', 'left'],
        size: ['normal', 'small', 'medium', 'large'],
        variant: ['light', 'filled'],
        color: ['default', ...COLORS],
      },
      cols: 'color',
      width: 440,
      render: v => (
        <EmptyState
          align={v.align as 'center'}
          size={v.size as 'normal'}
          variant={v.variant as 'light'}
          color={val(v.color)}
          icon={<Icon name="inbox" />}
          title="No messages yet"
          description="Messages people send you show up here."
        >
          <EmptyState.Actions>
            <Button color="primary">Write a message</Button>
            <Button>Import</Button>
          </EmptyState.Actions>
        </EmptyState>
      ),
      // a Title and a Paragraph with one plain string would become instances, and the two text properties can't reach into those
      act: host =>
        host
          .querySelectorAll('.empty-state-title, .empty-state-description')
          .forEach(el => {
            const span = document.createElement('span');
            span.append(...el.childNodes);
            el.append(span);
            Object.assign((el as HTMLElement).style, {
              alignSelf: 'stretch',
              maxWidth: 'none',
            }); /* longer words wrap when the box is narrow */
          }),
      text: {
        title: '.empty-state-title',
        description: '.empty-state-description',
      },
      show: {
        hasIcon: '.empty-state-indicator',
        hasDescription: '.empty-state-description',
        hasActions: '.empty-state-actions',
      },
      swap: { icon: '.empty-state-indicator' },
      slots: { actions: '.empty-state-actions' },
    },
  ],
  examples: [
    {
      title: 'A list with nothing in it yet',
      note: 'Say what will show up here, and offer the action that fills it.',
      width: 620,
      render: () => (
        <EmptyState
          icon={<Icon name="folder-open" />}
          title="No projects yet"
          description="Projects you create or join show up here."
        >
          <EmptyState.Actions>
            <Button color="primary">
              <Icon name="plus" />
              <span>New project</span>
            </Button>
            <Button>Browse templates</Button>
          </EmptyState.Actions>
        </EmptyState>
      ),
    },
    {
      title: 'A search with no results',
      note: 'Repeat what was searched for, and give a way back.',
      render: () => (
        <EmptyState
          size="small"
          icon={<Icon name="search" />}
          title="No invoices match “March”"
          titleAs="h3"
          description="Check the spelling, or clear the search."
        >
          <EmptyState.Actions>
            <Button size="small">Clear search</Button>
            <Button size="small">See all invoices</Button>
          </EmptyState.Actions>
        </EmptyState>
      ),
    },
    {
      title: 'In a card, aligned left',
      note: '`align="left"` suits short boxes, where a centered column would look lost.',
      render: () => (
        <Card header="Invoices">
          <EmptyState
            align="left"
            size="small"
            color="success"
            variant="filled"
            icon={<Icon name="check" />}
            title="All paid up"
            titleAs="h3"
            description="New invoices show up here when they arrive."
          />
        </Card>
      ),
    },
  ],
  docs: {
    summary:
      'Fills the space where content would be, says why it is empty and offers a next step.',
    anatomy: [
      [
        'indicator',
        'The circle with a picture in it. It is decoration, so say what it means in the title. Turn it off with `hasIcon`, and swap the picture with `icon`.',
      ],
      ['title', 'One short line that says what is missing.'],
      [
        'description',
        'A sentence or two under the title. Optional, `hasDescription`.',
      ],
      [
        'actions',
        'A row of buttons. Turn it off with `hasActions`, or change the buttons in the slot.',
      ],
    ],
    usage: [
      '`align="center"` stacks everything in a column. `align="left"` puts the circle beside the text.',
      '`variant="light"` is a soft tint and `variant="filled"` is a solid circle. Both take every `color`.',
      '`size` changes the circle, the text and the space around them together. Use small in cards, panels and tables, and large for a first-run page.',
    ],
    dos: [
      'Say what will show up here once there is something.',
      'Offer one main action that fills the space.',
      'After a search, repeat the words that were searched for.',
    ],
    donts: [
      "Don't show it while data is loading. Use a Skeleton or a Loader.",
      "Don't use it for a load that failed. Use a Message or a Notification.",
      "Don't blame the person for an empty result.",
    ],
    states: ['It has no states of its own. The buttons inside it have theirs.'],
    a11y: [
      'The title is always a heading. Pick its level, `titleAs`, to sit under the heading of the list it stands in for.',
      'The circle and its picture are hidden from screen readers.',
      'It does not announce itself. After a search, a status line next to the search field has to say that nothing matched.',
      'A "Clear search" button goes away with the empty state, so focus goes back to the search field.',
    ],
    props: [
      'icon',
      'title',
      'titleAs',
      'description',
      'color',
      'variant',
      'size',
      'align',
    ],
  },
});
