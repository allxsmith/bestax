import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button, Icon, LinkButton, Span, Title } from '@allxsmith/bestax-bulma';
import { Board } from '../composites/Board';
import { Key } from '../composites/Key';
import { lockVault, whyLocked } from '../composites/lock';
import { Mark } from '../composites/Mark';
import { PassphraseForm } from '../composites/PassphraseForm';
import { useTitle } from '../composites/useTitle';
import { store } from '../vault';

/** Keys for the picture, cut for it alone: a locked vault tells nobody its own. */
const PICTURE = ['brass-one', 'copper', 'sable', 'plume', 'harbor'];

/** Why it's locked, when nothing but a visit to this page locked it. */
const PUT_AWAY = 'Everything is put away.';

export function Locked() {
  useTitle('Locked');
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { from?: string } | null };
  const [isForgotten, setForgotten] = useState(false);
  // Worked out before it locks below, where an open vault still has the reason
  // for the time before.
  const [reason] = useState(
    () => (store.state() === 'locked' && whyLocked()) || PUT_AWAY
  );
  // Opening this page locks the vault, so it's never a picture of a lock.
  useEffect(() => {
    if (store.state() === 'open') void lockVault(PUT_AWAY);
  }, []);
  const open = () => void navigate(state?.from ?? '/', { replace: true });

  return (
    <main className="lock-page">
      <Board className="lock-board">
        <p className="site-brand">
          <Mark />
          Brasspeg
        </p>
        <div className="lock-keys" aria-hidden="true">
          {PICTURE.map((cut, at) => (
            <div key={cut} className="peg">
              <span className="peg-pin" />
              <Key
                shape={{ cut, cuts: 9 - (at % 3) }}
                metal={at === 3 ? 'steel' : 'brass'}
                length="var(--lock-key)"
              />
            </div>
          ))}
        </div>
        <p className="lock-words">Every password, behind one door.</p>
      </Board>
      <div className="lock-form">
        <div>
          <Title as="h1" textSize="2" mb="0">
            Locked
          </Title>
          <p className="lead">{reason}</p>
          <PassphraseForm action="Unlock" onOpen={open} />
          <p className="or">or</p>
          <Button
            isFullwidth
            onClick={async () => {
              await store.unlock({ passkey: true });
              open();
            }}
          >
            <Icon name="fingerprint" size="small" />
            <Span>Use a passkey</Span>
          </Button>
          <p className="lock-help">
            Forgot it?{' '}
            <LinkButton
              variant="underline"
              className="in-text"
              aria-expanded={isForgotten}
              onClick={() => setForgotten(!isForgotten)}
            >
              What you can do
            </LinkButton>
          </p>
          {isForgotten && (
            <p className="is-quiet">
              Nobody can look it up, and that’s the point. Unlock with a passkey
              and set a new one, or have your emergency contact ask for the
              spare key.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
