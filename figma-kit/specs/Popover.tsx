import {
  Popover,
  Button,
  Checkbox,
  Input,
  Select,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { wrap } from './_wrap';
const P = Popover as any;
/** The trigger has no element of its own in React, so it gets one here. */
const trigger = (el: Element) => wrap(el, 'trigger', '.popover-content');
const In = ({ children }: any) => (
  <div
    className="popover-content"
    style={{
      position: 'static',
      margin: 0,
      border: 0,
      boxShadow: 'none',
      background: 'none',
      width: 320,
      minWidth: 0,
      animation: 'none',
    }}
  >
    {children}
  </div>
);
/** A panel that would leave the window lines up with the other edge of its trigger, so there is room on the left while it is measured. */
const Room = ({ children }: any) => (
  <div style={{ paddingLeft: 400 }}>{children}</div>
);
const parts = [
  <P.Header key="1">Share this board</P.Header>,
  <P.Body key="2">
    <p style={{ width: 286 }}>Anyone with the link can view it.</p>
  </P.Body>,
  <P.Footer key="3">
    <Button size="small">Cancel</Button>
    <Button size="small" color="primary">
      Copy link
    </Button>
  </P.Footer>,
];
export default kit({
  name: 'Popover',
  group: 'Components',
  sets: [
    {
      name: 'Components/Popover/Header',
      of: P.Header,
      root: h => h.querySelector('.popover-header'),
      width: 320,
      description: 'The title of a popover.',
      render: () => (
        <In>
          <P.Header>Share this board</P.Header>
        </In>
      ),
      text: { children: ':root' },
    },
    {
      name: 'Components/Popover/Body',
      of: P.Body,
      root: h => h.querySelector('.kit-part'),
      width: 320,
      description: 'The content of a popover.',
      render: () => (
        <In>
          <div className="kit-part">
            <P.Body>
              <p>Anyone with the link can view it.</p>
            </P.Body>
          </div>
        </In>
      ),
      slots: {
        children: el =>
          el.matches('.popover-body') ? el : el.querySelector('.popover-body'),
      },
    },
    {
      name: 'Components/Popover/Footer',
      of: P.Footer,
      root: h => h.querySelector('.kit-part'),
      width: 320,
      description: 'The actions along the bottom of a popover.',
      render: () => (
        <In>
          <div className="kit-part">
            <P.Footer>
              <Button size="small">Cancel</Button>
              <Button size="small" color="primary">
                Copy link
              </Button>
            </P.Footer>
          </div>
        </In>
      ),
      slots: {
        children: el =>
          el.matches('.popover-footer')
            ? el
            : el.querySelector('.popover-footer'),
      },
    },
    {
      name: 'Components/Popover',
      of: Popover,
      root: h => h.querySelector('.popover'),
      when: (_, el) => !!el.querySelector(':scope > .popover-content'),
      gap: 260,
      pad: 300,
      description:
        'The trigger and the panel it opens. The panel hangs over whatever is next to the trigger, as it does in the browser.',
      cols: 'position',
      axes: {
        open: ['false', 'true'],
        position: ['bottom-left', 'top-right', 'top-left', 'bottom-right'],
      },
      render: v => (
        <Room>
          <Popover
            trigger={<Button>Share</Button>}
            defaultOpen={v.open === 'true'}
            position={v.position as 'top-left'}
          >
            {parts}
          </Popover>
        </Room>
      ),
      slots: { trigger, children: '.popover-content' },
      toVariant: p => ({ open: 'true', position: p.position ?? 'bottom-left' }),
    },
  ],
  examples: [
    {
      title: 'Filter a list',
      render: () => (
        <div style={{ width: 320, minHeight: 330 }}>
          <Popover defaultOpen trigger={<Button>Filter</Button>}>
            <P.Header>Filter orders</P.Header>
            <P.Body>
              <div
                style={{
                  width: 286,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <Select label="Status">
                  <option>Shipped</option>
                </Select>
                <Checkbox defaultChecked>Only mine</Checkbox>
              </div>
            </P.Body>
            <P.Footer>
              <Button size="small">Clear</Button>
              <Button size="small" color="primary">
                Apply
              </Button>
            </P.Footer>
          </Popover>
        </div>
      ),
    },
    {
      title: 'One quick field',
      note: 'Without a header or a footer. In code it then needs an `ariaLabel`.',
      render: () => (
        <div style={{ width: 320, minHeight: 170 }}>
          <Popover
            defaultOpen
            ariaLabel="Add a note"
            trigger={<Button>Add a note</Button>}
          >
            <P.Body>
              <div style={{ width: 286 }}>
                <Input label="Note" placeholder="Call back on Monday" />
              </div>
            </P.Body>
          </Popover>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A small panel with controls that opens next to the button people press.',
    anatomy: [
      ['trigger', 'The button that opens it. It sits in the `trigger` slot.'],
      [
        'panel',
        'The box, in the `children` slot. It is at least 192 pixels wide and at most 384.',
      ],
      ['header', 'The title: Popover / Header.'],
      ['body', 'The content: Popover / Body.'],
      ['footer', 'The actions, at the right: Popover / Footer.'],
    ],
    usage: [
      'Edit the `children` slot and fill it with Popover / Header, Popover / Body and Popover / Footer. Each one is optional.',
      '`position` is the corner it lines up with. In code, auto picks a side with room.',
      'For a list of actions, use Dropdown. For a preview on hover, use HoverCard. For a longer form, use Modal.',
    ],
    dos: [
      'Give it a title when it holds more than one field.',
      'Put the main action last in the footer.',
    ],
    donts: [
      "Don't open one popover from another.",
      "Don't use it for a warning people must answer. Use Dialog.",
    ],
    states: ['It is open or closed. `open` is the prop.'],
    a11y: [
      'Focus moves into the panel when it opens and goes back to the trigger when it closes.',
      'Tab stays inside the panel, and Escape or a click outside closes it.',
      'The header names the panel. Without one, name it with `ariaLabel`.',
    ],
    props: [
      'trigger',
      'open',
      'position',
      'ariaLabel',
      'closeOnClickOutside',
      'closeOnEscape',
      'trapFocus',
    ],
  },
});
