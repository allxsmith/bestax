import { useState, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  Icon,
  Select,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { monthsSince } from '../composites/dates';
import { Panel } from '../composites/Panel';
import { Pill } from '../composites/Pill';
import { setPrefs, usePrefs, type Prefs } from '../composites/prefs';
import { useTitle } from '../composites/useTitle';
import { useVault } from '../composites/useVault';
import { plural } from '../composites/words';

const DEVICE_ICONS = {
  laptop: 'laptop',
  phone: 'mobile-screen',
  tablet: 'tablet-screen-button',
} as const;
/** From how many months a device says it hasn't been used. */
const LONG_UNUSED = 2;

const WAITS: [number, string][] = [
  [1, '1 minute'],
  [5, '5 minutes'],
  [15, '15 minutes'],
  [60, '1 hour'],
  [0, 'Never'],
];
const CLEARS: [number, string][] = [
  [10, '10 seconds'],
  [30, '30 seconds'],
  [60, '60 seconds'],
  [0, 'Never'],
];
type Named<T> = {
  [K in keyof Prefs]: Prefs[K] extends T ? K : never;
}[keyof Prefs];
const SWITCHES: [Named<boolean>, string][] = [
  ['locksWhenHidden', 'When this tab is hidden for a minute'],
  ['locksOnSleep', 'When the computer sleeps'],
  ['asksAgain', 'Ask again before showing a password'],
];

function Setting({
  label,
  help,
  children,
}: {
  label: string;
  help?: { id: string; text: string };
  children: ReactNode;
}) {
  return (
    <div className="setting">
      <div>
        <span aria-hidden="true">{label}</span>
        {help && (
          <p id={help.id} className="is-quiet">
            {help.text}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

function Locking() {
  const prefs = usePrefs();
  const choice = (
    name: Named<number>,
    label: string,
    options: [number, string][],
    describedBy?: string
  ) => (
    <Select
      aria-label={label}
      aria-describedby={describedBy}
      value={prefs[name]}
      onChange={event => setPrefs({ [name]: Number(event.target.value) })}
    >
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </Select>
  );
  return (
    <Panel title="Lock the vault" text="It locks by itself when you walk away.">
      <Setting label="After you stop using it">
        {choice('lockAfter', 'Lock after you stop using it', WAITS)}
      </Setting>
      {SWITCHES.map(([name, label]) => (
        <Setting key={name} label={label}>
          <Switch
            aria-label={label}
            color="primary"
            checked={prefs[name]}
            onChange={event => setPrefs({ [name]: event.target.checked })}
          />
        </Setting>
      ))}
      <Setting
        label="Empty the clipboard"
        help={{
          id: 'clipboard-help',
          text: 'If you’re in another window by then, we do it once you’re back. A browser won’t let a page do it from behind.',
        }}
      >
        {choice(
          'clearsAfter',
          'Empty the clipboard after',
          CLEARS,
          'clipboard-help'
        )}
      </Setting>
    </Panel>
  );
}

function Devices() {
  const { act, store, devices } = useVault();
  const [isAsking, setAsking] = useState(false);
  const others = devices.filter(device => !device.isThisOne);
  return (
    <Panel
      title={`Signed in on ${devices.length} ${plural(devices.length, 'device')}`}
      text="Sign one out and it has to unlock from scratch."
      action={
        others.length > 1 && (
          <Button onClick={() => setAsking(true)}>Sign out all but this</Button>
        )
      }
    >
      <ul>
        {devices.map(device => {
          const months = monthsSince(device.used);
          return (
            <li key={device.id} className="person">
              <Icon name={DEVICE_ICONS[device.kind]} className="is-quiet" />
              <div className="person-words">
                <strong>
                  {device.name}
                  {months >= LONG_UNUSED && (
                    <Pill tone="old">Not used in {months} months</Pill>
                  )}
                </strong>
                <span className="is-quiet">
                  {device.isThisOne && 'This one. '}
                  {device.place}, {device.usedWords}
                </span>
              </div>
              {device.isThisOne ? (
                <Pill tone="good" icon="check">
                  Here
                </Pill>
              ) : (
                <Button
                  onClick={() =>
                    void act(
                      () => store.devices.signOut([device.id]),
                      `${device.name} is signed out.`
                    )
                  }
                >
                  Sign out
                  <span className="is-sr-only"> {device.name}</span>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <Dialog
        isOpen={isAsking}
        portal
        title="Sign out everywhere else?"
        message={`${others.map(device => device.name).join(', ')} will need your passphrase again.`}
        confirmText="Sign them out"
        focusCancel
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          void act(
            () => store.devices.signOut(others.map(device => device.id)),
            'Signed out everywhere but here.'
          );
        }}
      />
    </Panel>
  );
}

const WAYS = [
  {
    icon: 'key',
    title: 'Your passphrase',
    text: 'Changed Dec 2, 2026. Nobody can look it up for you.',
  },
  {
    icon: 'fingerprint',
    title: 'A passkey',
    text: 'On this laptop and your phone.',
  },
];

export function Settings() {
  useTitle('Locking and devices');
  return (
    <>
      <div className="page-head">
        <Title as="h1" textSize="3" mb="0">
          Locking and devices
        </Title>
      </div>
      <div className="two-columns is-wide-first">
        <div>
          <Locking />
        </div>
        <div>
          <Devices />
          <Panel title="Ways to unlock" isPadded>
            <ul className="ways">
              {WAYS.map(({ icon, title, text }) => (
                <li key={title}>
                  <Icon name={icon} />
                  <strong>{title}</strong>
                  <p className="is-quiet">{text}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
