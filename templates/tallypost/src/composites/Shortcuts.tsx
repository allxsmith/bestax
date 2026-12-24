// Every key and what it does, with the switch that turns the single ones off.
import {
  Column,
  Columns,
  Flex,
  Kbd,
  Modal,
  Paragraph,
  Span,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { setSingleKeys, useSingleKeys } from './useShortcuts';

const MAC = /Mac|iPhone|iPad/.test(navigator.userAgent);
const MOD = MAC ? '⌘' : 'Ctrl';

const GROUPS: [string, [string[], string, ('+' | 'then')?][]][] = [
  [
    'Moving',
    [
      [['J'], 'Next conversation'],
      [['K'], 'Previous conversation'],
      [['Enter'], 'Open it on its own'],
      [['G', 'I'], 'Go to the inbox', 'then'],
      [['/'], 'Search'],
    ],
  ],
  [
    'Working',
    [
      [['E'], 'Mark done'],
      [['Z'], 'Undo'],
      [['A'], 'Assign'],
      [['L'], 'Label'],
      [['H'], 'Snooze'],
      [['U'], 'Mark unread'],
      [['X'], 'Pick'],
      [['Shift', 'J'], 'Pick the next one too'],
    ],
  ],
  [
    'Writing',
    [
      [['C'], 'New message'],
      [['R'], 'Reply'],
      [['N'], 'Team note'],
      [[MOD, 'Enter'], 'Send'],
    ],
  ],
  [
    'Anywhere',
    [
      [[MOD, 'K'], 'Commands'],
      [['?'], 'This list'],
      [['Esc'], 'Close or clear'],
    ],
  ],
];

export const Keys = ({
  keys,
  separator,
}: {
  keys: string[];
  separator?: '+' | 'then';
}) => {
  const caps = keys.map(key => (
    <Kbd key={key} label={key === '⌘' ? 'Command' : undefined}>
      {key}
    </Kbd>
  ));
  return caps.length > 1 ? (
    <Kbd.Group separator={separator}>{caps}</Kbd.Group>
  ) : (
    caps[0]
  );
};

export function Shortcuts({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const on = useSingleKeys();
  return (
    <Modal
      active={open}
      onClose={onClose}
      modalCardTitle="Keyboard shortcuts"
      className="is-roomy"
      modalCardFoot={
        <Switch
          checked={on}
          onChange={event => setSingleKeys(event.target.checked)}
          color="primary"
        >
          Single-key shortcuts
        </Switch>
      }
    >
      <Columns isMultiline>
        {GROUPS.map(([name, rows]) => (
          <Column key={name} sizeTablet="half" py="2">
            <Title as="h3" textSize="6" mb="2">
              {name}
            </Title>
            {rows.map(([keys, text, separator]) => (
              <Flex
                key={text}
                justifyContent="space-between"
                alignItems="center"
                gap="2"
                py="1"
                className="ruled"
              >
                <Span>{text}</Span>
                <Keys keys={keys} separator={separator} />
              </Flex>
            ))}
          </Column>
        ))}
      </Columns>
      <Paragraph textSize="7">
        A key on its own does nothing while you’re typing.
      </Paragraph>
    </Modal>
  );
}
