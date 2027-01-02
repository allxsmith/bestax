// Asks the store for what the pages show, again after each change, and holds
// what every page shares: changes, secrets, the clipboard and the last word.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Button,
  Flex,
  Loader,
  Modal,
  Paragraph,
  Toast,
  useClipboard,
} from '@allxsmith/bestax-bulma';
import { store, type SecretField } from '../vault';
import { PassphraseForm } from './PassphraseForm';
import { canEmpty, emptyIn } from './clipboard';
import { getPrefs } from './prefs';
import { VaultContext, type Snapshot, type Vault } from './useVault';

const messageOf = (error: unknown) =>
  error instanceof Error ? `${error.message}.` : 'That didn’t work. Try again.';

async function snapshot(): Promise<Snapshot> {
  const [items, keys, people, shares, emergency, devices] = await Promise.all([
    store.items(),
    store.checkup(),
    store.people.list(),
    store.shares.list(),
    store.emergency.get(),
    store.devices.list(),
  ]);
  return { items, keys, people, shares, emergency, devices };
}

interface Word {
  id: number;
  text: string;
  isBad: boolean;
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const [held, setHeld] = useState<Snapshot>();
  const [word, setWord] = useState<Word>();
  const [made, setMade] = useState<readonly string[]>([]);
  const [handed, handOver] = useState('');
  const { copy } = useClipboard();

  const say = useCallback(
    (text: string, isBad = false) =>
      setWord(last => ({ id: (last?.id ?? 0) + 1, text, isBad })),
    []
  );

  const loadRef = useRef(0);
  const load = useCallback(async () => {
    loadRef.current += 1;
    const mine = loadRef.current;
    const next = await snapshot();
    // One that a later change overtook would put the old list back.
    if (mine === loadRef.current) setHeld(next);
  }, []);
  useEffect(() => {
    const refresh = () => {
      // Locking is a change too, and the layout leaves the page for it.
      if (store.state() === 'open')
        load().catch((error: unknown) => say(messageOf(error), true));
    };
    refresh();
    return store.subscribe(refresh);
  }, [load, say]);

  const act = useCallback<Vault['act']>(
    async (change, done) => {
      try {
        await change();
      } catch (error) {
        say(messageOf(error), true);
        return false;
      }
      // It's made by now, so a page that can't be read again isn't a failure:
      // whoever was told so would make it twice.
      try {
        await load();
        say(done);
      } catch {
        say(`${done} We couldn’t show it yet, so reload the page.`, true);
      }
      return true;
    },
    [load, say]
  );

  // The passphrase asked for again, and who waits for the answer.
  const [isAsking, setAsking] = useState(false);
  const answerRef = useRef<(isOpen: boolean) => void>(undefined);
  const answer = (isOpen: boolean) => {
    setAsking(false);
    answerRef.current?.(isOpen);
    answerRef.current = undefined;
  };
  const reveal = useCallback(
    async (id: string, field: SecretField, version?: string) => {
      if (getPrefs().asksAgain) {
        answerRef.current?.(false);
        const isOpen = await new Promise<boolean>(resolve => {
          answerRef.current = resolve;
          setAsking(true);
        });
        if (!isOpen) return null;
      }
      try {
        return await store.reveal(id, field, version);
      } catch (error) {
        say(messageOf(error), true);
        return null;
      }
    },
    [say]
  );

  const copyText = useCallback<Vault['copyText']>(
    async (name, text) => {
      const isCopied = await copy(text);
      if (!isCopied) {
        say('Your browser wouldn’t let us copy that.', true);
        return false;
      }
      const { clearsAfter } = getPrefs();
      emptyIn(clearsAfter);
      say(
        !clearsAfter
          ? `${name} copied.`
          : canEmpty()
            ? `${name} copied. We’ll empty the clipboard in ${clearsAfter} seconds, or once you’re back here.`
            : `${name} copied. This page can’t empty the clipboard, so copy something else after.`
      );
      return true;
    },
    [copy, say]
  );
  const copySecret = useCallback<Vault['copySecret']>(
    async (name, ...which) => {
      const secret = await reveal(...which);
      if (secret !== null) await copyText(name, secret);
    },
    [reveal, copyText]
  );

  const vault = useMemo<Vault | null>(
    () =>
      held
        ? {
            ...held,
            store,
            act,
            reveal,
            copySecret,
            copyText,
            say,
            made,
            setMade,
            handOver,
            handed,
          }
        : null,
    [held, act, reveal, copySecret, copyText, say, made, handed]
  );

  return (
    <>
      {held ? (
        <VaultContext value={vault}>{children}</VaultContext>
      ) : (
        <Flex justifyContent="center" p="6" className="main">
          <Loader aria-label="Opening the vault" />
        </Flex>
      )}
      <Modal
        active={isAsking}
        onClose={() => answer(false)}
        modalCardTitle="Your passphrase again"
        type="card"
      >
        {isAsking && (
          <>
            <Paragraph mb="4">
              You asked for this before a password is shown or copied.
            </Paragraph>
            <PassphraseForm action="Go on" onOpen={() => answer(true)}>
              <Button type="button" onClick={() => answer(false)}>
                Cancel
              </Button>
            </PassphraseForm>
          </>
        )}
      </Modal>
      {word && (
        <Toast
          key={word.id}
          message={word.text}
          type={word.isBad ? 'danger' : 'default'}
          position="bottom-left"
          duration={6000}
          pauseOnHover
          closable
          onClose={() =>
            setWord(now => (now?.id === word.id ? undefined : now))
          }
        />
      )}
    </>
  );
}
