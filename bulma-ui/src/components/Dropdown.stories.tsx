import { useEffect, useRef, useState } from 'react';
import { Dropdown } from './Dropdown';
import { Table } from '../elements/Table';

export default {
  title: 'Components/Dropdown',
  component: Dropdown,
  tags: ['autodocs'],
  subcomponents: { Item: Dropdown.Item, Divider: Dropdown.Divider },
};

export const Default = () => (
  <Dropdown label="Dropdown Menu">
    <Dropdown.Item>First Item</Dropdown.Item>
    <Dropdown.Item>Second Item</Dropdown.Item>
    <Dropdown.Divider />
    <Dropdown.Item>Third Item</Dropdown.Item>
    <Dropdown.Item>Fourth Item</Dropdown.Item>
    <Dropdown.Item>Fifth Item</Dropdown.Item>
  </Dropdown>
);

export const CustomTags = () => (
  <Dropdown label="Custom Dropdown Content">
    <Dropdown.Item as="a" href="https://example.com" target="_blank">
      Anchor Item
    </Dropdown.Item>
    <Dropdown.Item as="div">Div Item</Dropdown.Item>
    {/* The button form takes a button's props, and defaults `type` to
        "button" so an item inside a form does not submit it. */}
    <Dropdown.Item as="button" onClick={() => {}}>
      Button Item
    </Dropdown.Item>
  </Dropdown>
);

export const HoverableAndActive = () => (
  <Dropdown label="Hoverable + Active" hoverable active>
    <Dropdown.Item>Hover or Always Open</Dropdown.Item>
    <Dropdown.Item>Second</Dropdown.Item>
    <Dropdown.Divider />
    <Dropdown.Item>Another</Dropdown.Item>
  </Dropdown>
);

export const Right = () => (
  <Dropdown label="Dropdown Right" right ml="6">
    <Dropdown.Item>Right 1</Dropdown.Item>
    <Dropdown.Item>Right 2</Dropdown.Item>
  </Dropdown>
);

// Forwarded ref — the root `.dropdown` div, here measured on mount. The ref is
// merged with the internal one, so outside-click still closes the menu.
export const ForwardedRef = () => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);

  useEffect(() => {
    setWidth(dropdownRef.current?.getBoundingClientRect().width ?? null);
  }, []);

  return (
    <>
      <Dropdown ref={dropdownRef} label="Measured Dropdown" mb="3">
        <Dropdown.Item>First Item</Dropdown.Item>
        <Dropdown.Item>Second Item</Dropdown.Item>
      </Dropdown>
      <p>
        Root width from the forwarded ref:{' '}
        {width === null ? '—' : `${Math.round(width)}px`}
      </p>
    </>
  );
};

export const Up = () => (
  <>
    <br />
    <br />
    <br />
    <br />
    <br />
    <br />
    <br />
    <Dropdown label="Dropdown Up" up>
      <Dropdown.Item>Up 1</Dropdown.Item>
      <Dropdown.Item>Up 2</Dropdown.Item>
    </Dropdown>
  </>
);

// Each item's `onClick` records its label below, so activating one with Enter
// or Space shows the same result as clicking it.
export const KeyboardAccessible = () => {
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <>
      <Dropdown label="Focus me, then press ArrowDown or Enter" mb="3">
        <Dropdown.Item onClick={() => setChosen('First Item')}>
          First Item
        </Dropdown.Item>
        <Dropdown.Item onClick={() => setChosen('Second Item')}>
          Second Item
        </Dropdown.Item>
        <Dropdown.Divider />
        <Dropdown.Item onClick={() => setChosen('Third Item')}>
          Third Item
        </Dropdown.Item>
      </Dropdown>
      <p>Last activated item: {chosen ?? 'none yet'}</p>
    </>
  );
};
KeyboardAccessible.parameters = {
  docs: {
    description: {
      story:
        'Implements the WAI-ARIA Menu Button pattern: ArrowDown/Enter/Space open the menu and focus the first item, ArrowUp opens and focuses the last item, ArrowDown/ArrowUp wrap between items, Home/End jump to the first/last item, typing a letter moves to the next item that starts with it, Enter/Space activate the focused item as a click would, focus returns to the trigger when running an item (by click or by key) closes the menu, and Escape closes the menu and returns focus to the trigger.',
    },
  },
};

// A row's "more actions" menu. `icon` draws the trigger as the glyph alone,
// with no caret, and `label` names the trigger and the menu without showing,
// so each row's menu says which file it acts on.
export const IconTrigger = () => {
  const [lastAction, setLastAction] = useState<string | null>(null);
  const files = ['report.pdf', 'budget.xlsx', 'notes.md'];

  return (
    <>
      <Table isFullwidth>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>File</Table.Th>
            <Table.Th textAlign="right">Actions</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {files.map(file => (
            <Table.Tr key={file}>
              <Table.Td isVcentered>{file}</Table.Td>
              <Table.Td textAlign="right" isVcentered isNarrow>
                <Dropdown icon="ellipsis" label={`Actions for ${file}`} right>
                  <Dropdown.Item
                    as="button"
                    onClick={() => setLastAction(`renamed ${file}`)}
                  >
                    Rename
                  </Dropdown.Item>
                  <Dropdown.Item
                    as="button"
                    onClick={() => setLastAction(`moved ${file}`)}
                  >
                    Move
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item
                    as="button"
                    onClick={() => setLastAction(`deleted ${file}`)}
                  >
                    Delete
                  </Dropdown.Item>
                </Dropdown>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      <p>Last action: {lastAction ?? 'none yet'}</p>
    </>
  );
};
IconTrigger.parameters = {
  docs: {
    description: {
      story:
        'With `icon`, the trigger is the glyph alone, drawn the way `IconButton` draws one, with no caret. `label` names the trigger and the menu without showing, through a hidden element they both point at, and the menu keeps every key and focus behavior of the default trigger.',
    },
  },
};

export const CompoundUsage = () => (
  <Dropdown label="Compound Dropdown" active>
    <Dropdown.Item>First Item</Dropdown.Item>
    <Dropdown.Item>Second Item</Dropdown.Item>
    <Dropdown.Divider />
    <Dropdown.Item>Third Item</Dropdown.Item>
  </Dropdown>
);
