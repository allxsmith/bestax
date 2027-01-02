import { Button, Buttons, Icon, IconButton } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const row = (el: Element) =>
  el.matches('.buttons') ? el : el.querySelector('.buttons');
export default kit({
  name: 'Buttons',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Buttons',
      of: Buttons,
      description: 'A row of buttons with the right space between them.',
      width: 480,
      axes: {
        hasAddons: [false, true],
        align: ['default', 'isCentered', 'isRight'],
        size: ['default', 'small', 'medium', 'large'],
      },
      cols: 'align',
      render: v => {
        const size = val(v.size);
        return (
          <div data-kit-name="Buttons">
            <Buttons
              hasAddons={v.hasAddons === 'true'}
              isCentered={v.align === 'isCentered'}
              isRight={v.align === 'isRight'}
              size={size}
            >
              {v.hasAddons === 'true' ? (
                <>
                  <Button size={size}>Day</Button>
                  <Button size={size}>Week</Button>
                  <Button size={size}>Month</Button>
                </>
              ) : (
                <>
                  <Button size={size} color="primary">
                    Save
                  </Button>
                  <Button size={size}>Cancel</Button>
                </>
              )}
            </Buttons>
          </div>
        );
      },
      slots: { children: row },
      toVariant: p => ({
        align: p.isCentered ? 'isCentered' : p.isRight ? 'isRight' : 'default',
        size: p.size ?? 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Form actions',
      note: 'The main action comes first.',
      render: () => (
        <Buttons>
          <Button color="primary">Create project</Button>
          <Button>Cancel</Button>
        </Buttons>
      ),
    },
    {
      title: 'Joined',
      note: 'With `hasAddons`, for actions that belong together.',
      render: () => (
        <Buttons hasAddons>
          <Button>
            <Icon name="reply" />
            <span>Reply</span>
          </Button>
          <Button>
            <Icon name="share" />
            <span>Forward</span>
          </Button>
          <Button>
            <Icon name="box-archive" />
            <span>Archive</span>
          </Button>
        </Buttons>
      ),
    },
    {
      title: 'End of a dialog',
      place: 'start',
      render: () => (
        <Buttons isRight>
          <Button>Keep editing</Button>
          <Button color="danger">Discard draft</Button>
        </Buttons>
      ),
    },
    {
      title: 'Toolbar',
      render: () => (
        <Buttons>
          <Button color="link">New event</Button>
          <IconButton icon="magnifying-glass" aria-label="Search events" />
          <IconButton icon="filter" aria-label="Filter events" />
        </Buttons>
      ),
    },
  ],
  docs: {
    summary:
      'Puts several buttons in a row, with the same space between them, and wraps them when there is no room.',
    anatomy: [
      [
        'group',
        'The full-width row. It sets the space, the alignment and the size.',
      ],
      [
        'children',
        'The slot for Button, IconButton, LinkButton, ToggleButton and CopyButton.',
      ],
    ],
    usage: [
      '`align` stands for two props: `isCentered` and `isRight`. The default is left.',
      '`size` sets every button in the group. In Figma, also set `size` on each button you put in the slot.',
      'With `hasAddons` the buttons touch. Only the first and the last keep their round corners.',
    ],
    dos: [
      'Put the main action first, and make it the only solid color.',
      'Keep the labels short, so the row fits on a phone.',
    ],
    donts: [
      "Don't use joined buttons for a choice of one. Use SegmentedControl.",
      "Don't mix sizes in one row.",
    ],
    a11y: [
      'The group adds nothing for a screen reader. Each button needs a clear label of its own.',
      'For a set of toggles, give the group a role and a name.',
    ],
    props: ['hasAddons', 'isCentered', 'isRight', 'size', 'children'],
  },
});
