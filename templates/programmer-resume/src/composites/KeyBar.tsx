import { useEffect, useRef, type ReactNode } from 'react';
import { Button, Icon, IconButton, Input } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { RESUME } from '../data/resume';
import { useHasKeys } from './hooks';

/** A button that shows the key that does the same. */
function Key({
  name,
  children,
  more,
  onClick,
}: {
  name: string;
  children: ReactNode;
  /** The rest of its name, when the words on it don't say enough. */
  more?: string;
  onClick: () => void;
}) {
  const hasKeys = useHasKeys();
  return (
    <Button onClick={onClick}>
      {hasKeys && <kbd aria-hidden="true">{name}</kbd>}
      <span>
        {children}
        {more && <span className="sr-only"> {more}</span>}
      </span>
    </Button>
  );
}

export interface Keys {
  next: () => void;
  back: () => void;
  who: () => void;
  view: () => void;
  print: () => void;
  copy: () => void;
  help: () => void;
}

export interface Finder {
  word: string;
  isOpen: boolean;
  total: number;
  /** Which match is on show, from 0. */
  at: number;
  open: () => void;
  close: () => void;
  clear: () => void;
  look: (word: string) => void;
  step: (by: 1 | -1) => void;
}

/** The keys along the bottom, each of them a button, and the find field. */
export function KeyBar({
  keys,
  finder,
  note,
  said,
}: {
  keys: Keys;
  finder: Finder;
  /** Where the reader is. */
  note: string;
  /** What just happened, which a StatusRegion says aloud. */
  said?: string;
}) {
  const { isOpen, total, at } = finder;
  const word = finder.word.trim();
  const count = total ? `${at + 1} of ${total}` : 'not here';
  return (
    <div className="key-bar">
      {said && (
        <p className="key-said" aria-hidden="true">
          {said}
        </p>
      )}
      {isOpen ? (
        <FindField finder={finder} count={count} />
      ) : (
        <>
          <div className="key-list is-wide-only">
            <Key name="j" more="entry" onClick={keys.next}>
              next
            </Key>
            <Key name="k" more="an entry" onClick={keys.back}>
              back
            </Key>
            <Key name="/" onClick={finder.open}>
              find
            </Key>
            <Key name="f" onClick={keys.who}>
              who it’s for
            </Key>
            <Key name="v" more="as something else" onClick={keys.view}>
              view
            </Key>
            <Key name="p" onClick={keys.print}>
              print
            </Key>
            <Key name="y" onClick={keys.copy}>
              copy email
            </Key>
          </div>
          {!word && (
            <div className="key-list is-narrow-only">
              <Button as="a" href={`mailto:${RESUME.email}`}>
                <Icon name="envelope" variant="regular" />
                <span>Email</span>
              </Button>
              <Button onClick={keys.print}>
                <Icon name="print" />
                <span>Print</span>
              </Button>
              <Button onClick={finder.open}>
                <Icon name="magnifying-glass" />
                <span>Find</span>
              </Button>
            </div>
          )}
          {word ? (
            <div className="key-found">
              <p>
                <span className="key-word">“{word}”</span>, {count}
              </p>
              <IconButton
                icon={<Icon name="chevron-down" />}
                aria-label="Next match"
                disabled={!total}
                onClick={() => finder.step(1)}
              />
              <IconButton
                icon={<Icon name="xmark" />}
                aria-label="Stop finding"
                onClick={finder.clear}
              />
            </div>
          ) : (
            <p className="key-note is-wide-only">{note}</p>
          )}
          <div className="key-list is-wide-only is-last">
            <Key name="?" onClick={keys.help}>
              all keys
            </Key>
          </div>
          <div className="key-list is-narrow-only is-last">
            <SchemeToggle />
          </div>
        </>
      )}
    </div>
  );
}

function FindField({ finder, count }: { finder: Finder; count: string }) {
  const fieldRef = useRef<HTMLInputElement>(null);
  useEffect(() => fieldRef.current?.select(), []);
  return (
    <form
      role="search"
      className="key-find"
      onSubmit={event => {
        event.preventDefault();
        finder.close();
      }}
    >
      <Icon name="magnifying-glass" />
      <Input
        ref={fieldRef}
        type="search"
        aria-label="Find a word"
        placeholder="A word, like rust"
        autoComplete="off"
        autoCapitalize="none"
        enterKeyHint="search"
        value={finder.word}
        onChange={event => finder.look(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Escape') finder.clear();
        }}
      />
      <p role="status">{finder.word.trim() && count}</p>
      <Button type="submit">Done</Button>
    </form>
  );
}
