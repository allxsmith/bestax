import { Modal, Paragraph, Switch } from '@allxsmith/bestax-bulma';
import { setHasKeys, useHasKeys } from './hooks';

const KEYS: [string, string][] = [
  ['j', 'Next entry'],
  ['k', 'Entry before'],
  ['/', 'Find a word'],
  ['n', 'Next match'],
  ['f', 'Who it’s for'],
  ['v', 'Next view'],
  ['1 2', 'One page or two'],
  ['p', 'Print'],
  ['y', 'Copy my email'],
  ['d', 'Light or dark'],
  [':', 'Type a command'],
  ['Esc', 'Back'],
];

/** Every key and what it does, and the way to turn them off. */
export function KeysDialog({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const hasKeys = useHasKeys();
  return (
    <Modal
      isActive={isOpen}
      onClose={onClose}
      type="card"
      modalCardTitle="Keys"
      className="keys"
    >
      <Paragraph className="is-quiet">
        Each of these is a button on the page too.
      </Paragraph>
      <dl className={hasKeys ? undefined : 'is-off'}>
        {KEYS.map(([key, does]) => (
          <div key={key}>
            <dt>
              <kbd>{key}</kbd>
            </dt>
            <dd>{does}</dd>
          </div>
        ))}
      </dl>
      <div className="keys-switch">
        <p>
          <b id="single-keys">Single-key shortcuts</b>
          <span id="single-keys-why">Turn them off if they get in the way</span>
        </p>
        <Switch
          checked={hasKeys}
          onChange={event => setHasKeys(event.target.checked)}
          color="primary"
          aria-labelledby="single-keys"
          aria-describedby="single-keys-why"
        />
      </div>
    </Modal>
  );
}
