import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import {
  Box,
  Button,
  EmptyState,
  Icon,
  IconButton,
  LinkButton,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Board, Hung } from '../composites/Board';
import { Secret } from '../composites/Secret';
import { useBoard } from '../composites/trouble';
import { useNewKey } from '../composites/useNewKey';
import { useTitle } from '../composites/useTitle';
import { useVault } from '../composites/useVault';
import { capitalized, inWords, plural } from '../composites/words';
import { makePassword, RECIPES } from '../vault/maker';
import type { LoginSummary } from '../vault';

/** What a site that turns the first one down usually takes. */
const SHORTER = { ...RECIPES.letters, length: 12 };

function Step({
  at,
  title,
  isDone,
  isNext,
  children,
}: {
  at: number;
  title: string;
  isDone?: boolean;
  isNext?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <Box className={isDone || isNext ? 'step' : 'step is-later'}>
        <span className="step-at">
          {isDone ? <Icon name="check" size="small" /> : at}
        </span>
        <div className="step-words">
          <Title as="h2" textSize="5">
            {title}
            {isDone && <span className="is-sr-only">, done</span>}
          </Title>
          {children}
        </div>
      </Box>
    </li>
  );
}

function Changed({ login }: { login: LoginSummary }) {
  const { toDo } = useBoard();
  const next = toDo.find(each => each.id !== login.id);
  useEffect(() => document.getElementById('changed')?.focus(), []);
  return (
    <div className="changed">
      <Title as="h1" textSize="2" mb="0" id="changed" tabIndex={-1}>
        {login.name} has a new key
      </Title>
      <p className="lead">
        The old one is in its history, in case you need it again.{' '}
        {toDo.length > 0
          ? `${capitalized(inWords(toDo.length))} ${plural(toDo.length, 'login')} left to sort out.`
          : 'That was the last one to sort out.'}
      </p>
      <div className="form-actions">
        {next ? (
          <Button as={Link} to={`/checkup/${next.id}`} color="primary">
            <Span>Next: {next.name}</Span>
            <Icon name="arrow-right" size="small" />
          </Button>
        ) : (
          <Button as={Link} to="/checkup" color="primary">
            See the board
          </Button>
        )}
        <Button as={Link} to={`/items/${login.id}`}>
          Open {login.name}
        </Button>
      </div>
    </div>
  );
}

function ChangeLogin({
  login,
  held,
}: {
  login: LoginSummary;
  /** The password copied on an earlier visit, which the site may have by now. */
  held?: string;
}) {
  const { act, store, say, copyText, copySecret } = useVault();
  const { hangingOf } = useBoard();
  const [password, setPassword] = useState(
    () => held ?? makePassword(RECIPES.words)
  );
  const [isOpened, setOpened] = useState(Boolean(held));
  // Which one was copied, and not only that one was, so a copy that ends after
  // another is on show doesn't count for it.
  const [copied, setCopied] = useState(held);
  const isCopied = copied === password;
  /**
   * The one the site may have. A browser that refuses the copy counts too,
   * since the password can still be typed in from here.
   */
  const [handedOver, setHandedOver] = useState(held);
  const isHandedOver = handedOver === password;
  const [isRefused, setRefused] = useState(false);
  const [isChanged, setChanged] = useState(false);
  // The key it hangs on now, kept so the picture doesn't change under the word.
  const [old] = useState(() => hangingOf(login.id));
  const key = useNewKey(password);
  const others = (old?.logins.length ?? 1) - 1;

  return (
    <>
      <Link to="/checkup" className="back-link">
        <Icon name="chevron-left" size="small" />
        Checkup
      </Link>
      <div className="two-columns is-wide-last">
        {isChanged ? (
          <Changed login={login} />
        ) : (
          <div>
            <Title as="h1" textSize="2" mb="0">
              A new key for {login.name}
            </Title>
            <p className="lead">
              {others > 0 &&
                `One of ${inWords(others + 1)} that share a password. `}
              {login.name} has to change it too, so keep its page open beside
              this one.
            </p>
            <ol className="steps-list">
              <Step
                at={1}
                title={`Open ${login.name}’s password page`}
                isDone={isOpened}
                isNext
              >
                <p className="is-quiet">
                  {isOpened
                    ? `${login.site} would be open in a new tab, if it were real.`
                    : `It’s at ${login.site}.`}
                </p>
                {!isOpened && (
                  <Button
                    mt="3"
                    onClick={() => {
                      setOpened(true);
                      say(
                        `${login.site} is invented, so there’s nothing to open.`
                      );
                    }}
                  >
                    <Span>Open it</Span>
                    <Icon name="arrow-up-right-from-square" size="small" />
                  </Button>
                )}
              </Step>
              <Step
                at={2}
                title="Give it the new password"
                isDone={isCopied}
                isNext={isOpened}
              >
                {password === held && (
                  <p className="is-quiet">
                    You copied this one before, and {login.name} may have it
                    already.
                  </p>
                )}
                {isRefused && (
                  <p className="is-quiet">
                    Some sites won’t take a long one, or a hyphen. Here’s one of{' '}
                    {SHORTER.length} characters.
                  </p>
                )}
                <div className="new-password" aria-live="polite">
                  <Secret value={password} />
                  <div className="line-actions">
                    <IconButton
                      icon="arrows-rotate"
                      aria-label="Make another"
                      onClick={() =>
                        setPassword(
                          makePassword(isRefused ? SHORTER : RECIPES.words)
                        )
                      }
                    />
                    <Button
                      color="primary"
                      onClick={async () => {
                        if (await copyText('The new password', password))
                          setCopied(password);
                        await store.holdNext(login.id, password);
                        setHandedOver(password);
                      }}
                    >
                      <Icon name="copy" size="small" />
                      <Span>Copy</Span>
                    </Button>
                  </div>
                </div>
                <p className="is-quiet">
                  It asks for the old one first.{' '}
                  <LinkButton
                    variant="underline"
                    className="in-text"
                    onClick={() =>
                      void copySecret('The old password', login.id, 'password')
                    }
                  >
                    Copy the old password
                  </LinkButton>
                </p>
              </Step>
              <Step at={3} title="Say it worked" isNext={isHandedOver}>
                <p className="is-quiet">
                  {!isHandedOver && 'Copy the new password first. '}
                  Nothing changes in your vault until you say it worked. The old
                  key moves to this login’s history.
                </p>
              </Step>
            </ol>
            <div className="form-actions steps-actions">
              <Button
                color="primary"
                disabled={!isHandedOver}
                onClick={async () => {
                  const { key: _key, set: _set, changed: _on, ...kept } = login;
                  const isSaved = await act(
                    () => store.save({ ...kept, password }),
                    `${login.name} hangs on a key of its own.`
                  );
                  if (isSaved) setChanged(true);
                }}
              >
                It worked, hang the new key
              </Button>
              <Button
                onClick={() => {
                  setRefused(true);
                  setPassword(makePassword(SHORTER));
                }}
              >
                {login.name} said no
              </Button>
            </div>
          </div>
        )}
        <Board className="swap">
          <div className="swap-keys">
            <section>
              <h2 className="rail-title">
                {isChanged ? 'Came off this one' : 'Comes off this one'}
              </h2>
              {old && (
                <div className="peg">
                  <Hung
                    shape={old.key}
                    metal={old.metal}
                    tags={
                      isChanged
                        ? old.logins.filter(each => each.id !== login.id)
                        : old.logins
                    }
                  />
                </div>
              )}
            </section>
            <section>
              <h2 className="rail-title">
                {isChanged ? 'Hangs on its own' : 'Goes on its own'}
              </h2>
              {key && (
                <div className="peg">
                  <Hung shape={key} tags={[login]} />
                </div>
              )}
            </section>
          </div>
          <p className="is-quiet">
            {isChanged ? '' : 'Then '}
            {others > 0
              ? `${isChanged ? capitalized(inWords(others)) : inWords(others)} ${plural(others, 'is', 'are')} left on the old key.`
              : `${isChanged ? 'Nothing' : 'nothing'} is left on the old key.`}
          </p>
        </Board>
      </div>
    </>
  );
}

/** Looks for a password on its way first, so a new one never covers it. */
function Held({ login }: { login: LoginSummary }) {
  const { store } = useVault();
  const [found, setFound] = useState<{ password?: string }>();
  useEffect(() => {
    let isCurrent = true;
    const show = (password?: string) => isCurrent && setFound({ password });
    store.next(login.id).then(show, () => show());
    return () => {
      isCurrent = false;
    };
  }, [store, login.id]);
  return found ? <ChangeLogin login={login} held={found.password} /> : null;
}

export function Change() {
  const { items } = useVault();
  const { id } = useParams();
  const login = items.find(item => item.id === id);
  const isLogin = login?.kind === 'login';
  useTitle(isLogin ? `A new key for ${login.name}` : 'Not in the vault');
  if (!isLogin)
    return (
      <EmptyState
        icon={<Icon name="key" />}
        title="No login here"
        titleAs="h1"
        description="It may have been deleted, or the address is wrong."
      >
        <Button as={Link} to="/checkup">
          Back to the checkup
        </Button>
      </EmptyState>
    );
  return <Held key={login.id} login={login} />;
}
