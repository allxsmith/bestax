import { useState } from 'react';
import {
  Button,
  Buttons,
  Icon,
  Paragraph,
  Radio,
  Radios,
  Sidebar,
} from '@allxsmith/bestax-bulma';
import { useFaucet } from '../faucet.tsx';
import {
  allWorking,
  behave,
  BEHAVIORS,
  mock,
  startAgain,
  type Part,
} from '../fittings/mock-state.ts';

const PARTS: { part: Part; title: string; icon: string; file: string }[] = [
  { part: 'signIn', title: 'Sign-in', icon: 'user', file: 'mockSignIn' },
  {
    part: 'humanCheck',
    title: 'Human check',
    icon: 'shield-halved',
    file: 'mockHumanCheck',
  },
  { part: 'payout', title: 'Payout', icon: 'droplet', file: 'mockPayout' },
];

const WORDS: Record<string, string> = {
  works: 'Works',
  'too-new': 'Too new an account',
  'turned-away': 'Turned away',
  'not-answering': 'Not answering',
  fails: 'Fails',
  slow: 'Slow',
  claimed: 'Already claimed',
  'day-empty': 'Day’s limit reached',
  dry: 'Reservoir dry',
  paused: 'Paused',
  'address-refused': 'Address refused',
};

/**
 * The demo's own panel: how each mock part behaves, so every state of the page
 * can be seen. A faucet of your own doesn't want it, so delete its line in
 * pages/Home.tsx, and this file with the mocks.
 */
export function TryEveryState() {
  const { reload } = useFaucet();
  const [isOpen, setOpen] = useState(false);
  const [behavior, setBehavior] = useState(mock.behavior);

  const choose = (part: Part, value: string) => {
    behave(part, value);
    setBehavior(mock.behavior);
    void reload();
  };
  const again = () => {
    startAgain();
    void reload();
  };

  return (
    <>
      <Button color="ghost" size="small" onClick={() => setOpen(true)}>
        <Icon name="flask" />
        <span>Try every state</span>
      </Button>
      <Sidebar
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        position="right"
        width="min(28.75rem, 100vw)"
        aria-labelledby="try-title"
        className="try"
      >
        <Sidebar.Header>
          <Sidebar.Title id="try-title">Try every state</Sidebar.Title>
          <Sidebar.Close onClick={() => setOpen(false)} />
        </Sidebar.Header>
        <Sidebar.Body>
          <Paragraph className="is-quiet">
            Three parts plug into this faucet. Pick how each one behaves, and
            the page follows. Only the demo has this panel.
          </Paragraph>
          {PARTS.map(({ part, title, icon, file }) => (
            <div key={part} className="try-part">
              <div className="try-head">
                <Icon name={icon} className="step-icon" />
                <strong id={`try-${part}`}>{title}</strong>
                <span className="is-mono">{file}</span>
              </div>
              <Radios
                aria-labelledby={`try-${part}`}
                className="picks"
                value={behavior[part]}
                onChange={value => choose(part, value)}
              >
                {BEHAVIORS[part].map(value => (
                  <Radio key={value} value={value}>
                    {WORDS[value]}
                  </Radio>
                ))}
              </Radios>
            </div>
          ))}
          <Buttons mt="6">
            <Button color="primary" onClick={again}>
              Start the claim again
            </Button>
            <Button
              onClick={() => {
                allWorking();
                setBehavior(mock.behavior);
                again();
              }}
            >
              All back to working
            </Button>
          </Buttons>
        </Sidebar.Body>
      </Sidebar>
    </>
  );
}
