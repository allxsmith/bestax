import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import {
  Paragraph,
  SkipLink,
  StatusRegion,
  Theme,
  useClipboard,
} from '@allxsmith/bestax-bulma';
import { getScheme, setMode, useColorMode } from './blocks/color-scheme';
import { ScrollMemory } from './blocks/scroll-memory';
import { KeyBar } from './composites/KeyBar';
import { KeysDialog } from './composites/KeysDialog';
import { PrintCopy } from './composites/PrintCopy';
import { Printer } from './composites/Printer';
import { FindContext, announce, useSay, type Desk } from './composites/hooks';
import { useKeys } from './composites/useKeys';
import { useMatches } from './composites/useMatches';
import {
  EVERYONE,
  VIEWS,
  addressOf,
  pickOf,
  type Pick,
  type Said,
} from './data/pick';
import { NOTICE, RESUME } from './data/resume';

const after = <T,>(list: readonly T[], item: T) =>
  list[(list.indexOf(item) + 1) % list.length]!;

const entries = () => [
  ...document.querySelectorAll<HTMLElement>('#paper [data-entry]'),
];

export function Layout() {
  const { mode } = useColorMode();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const pick = pickOf(pathname, search);
  const word = new URLSearchParams(search).get('find') ?? '';
  // A phone's keyboard puts a space after the word it offers.
  const sought = word.trim();

  const go = (change: Partial<Pick>) =>
    void navigate(addressOf({ ...pick, ...change }, word), {
      preventScrollReset: true,
    });

  const [lines, setLines] = useState<number[]>([]);
  const [said, say] = useSay();
  const [hasHelp, setHasHelp] = useState(false);

  // The entry the reader is on, by j and k or by the Tab key.
  const page = `${pathname} ${pick.who} ${pick.pages}`;
  const [here, setHere] = useState({ page: '', note: '' });
  const hereRef = useRef<HTMLElement>(undefined);
  const mark = (entry: HTMLElement | undefined) => {
    hereRef.current?.removeAttribute('data-here');
    hereRef.current = entry;
    entry?.setAttribute('data-here', '');
    const all = entries();
    setHere({
      page,
      note: entry
        ? `${entry.dataset.entry}, ${all.indexOf(entry) + 1} of ${all.length}`
        : '',
    });
  };
  const move = (by: 1 | -1) => {
    const all = entries();
    const at = hereRef.current ? all.indexOf(hereRef.current) : -1;
    const next = at < 0 ? (by > 0 ? 0 : all.length - 1) : at + by;
    all[Math.min(Math.max(next, 0), all.length - 1)]?.focus();
  };
  // A link to one entry goes to it.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.focus();
  }, [hash, pathname]);

  const [isFinding, setIsFinding] = useState(false);
  const matches = useMatches(sought, page);
  const look = (next: string) =>
    void navigate(addressOf(pick, next), {
      replace: true,
      preventScrollReset: true,
    });
  const toPaper = () =>
    document.getElementById('paper')?.focus({ preventScroll: true });

  const { copy } = useClipboard();
  const copyEmail = () =>
    void copy(RESUME.email).then(isCopied =>
      say(
        isCopied ? `Copied ${RESUME.email}` : `Can’t copy. It’s ${RESUME.email}`
      )
    );
  const print = () => window.print();

  const onSaid = (order: Said) => {
    if (order.do === 'pick')
      void navigate(addressOf(order.pick, word), { preventScrollReset: true });
    if (order.do === 'find') look(order.word);
    if (order.do === 'print') print();
    if (order.do === 'help') setHasHelp(true);
    if (order.do === 'copy') copyEmail();
  };

  const keys = {
    next: () => move(1),
    back: () => move(-1),
    who: () => go({ who: after(EVERYONE, pick.who) }),
    view: () => go({ as: after(VIEWS, pick.as) }),
    print,
    copy: copyEmail,
    help: () => setHasHelp(true),
  };
  const finder = {
    ...matches,
    word,
    isOpen: isFinding,
    open: () => {
      mark(undefined);
      setIsFinding(true);
    },
    close: () => {
      setIsFinding(false);
      toPaper();
    },
    clear: () => {
      setIsFinding(false);
      look('');
      toPaper();
    },
    look,
  };
  useKeys({
    j: keys.next,
    k: keys.back,
    f: keys.who,
    v: keys.view,
    p: keys.print,
    y: keys.copy,
    '?': keys.help,
    '/': finder.open,
    n: () => sought && matches.step(1),
    N: () => sought && matches.step(-1),
    1: () => go({ pages: 1 }),
    2: () => go({ pages: 2 }),
    d: () => setMode(getScheme() === 'dark' ? 'light' : 'dark'),
    ':': () => {
      const field = document.querySelector<HTMLInputElement>('#command');
      field?.focus();
      field?.select();
    },
    Escape:
      word || here.note
        ? () => {
            if (word) look('');
            mark(undefined);
            toPaper();
          }
        : undefined,
  });

  const desk: Desk = { pick, go, say };
  return (
    <Theme isRoot colorMode={mode}>
      <div className="screen">
        <SkipLink href="#paper">Skip to the resume</SkipLink>
        <Printer
          pick={pick}
          lines={lines}
          go={go}
          onSaid={onSaid}
          onPrint={print}
        />
        <main
          id="paper"
          className={`paper is-${pick.as}`}
          tabIndex={-1}
          onFocus={event => {
            const entry =
              event.target.closest<HTMLElement>('[data-entry]') ?? undefined;
            if (entry && entry !== hereRef.current) mark(entry);
          }}
        >
          <div className="paper-text">
            <FindContext value={sought}>
              <Outlet context={desk} />
            </FindContext>
          </div>
        </main>
        <footer className="foot">
          {NOTICE && <Paragraph className="made-up">{NOTICE}</Paragraph>}
          <KeyBar
            keys={keys}
            finder={finder}
            note={here.page === page ? here.note : ''}
            said={said?.text}
          />
        </footer>
        <StatusRegion items={said ? [said] : []} describe={announce} />
        <KeysDialog isOpen={hasHelp} onClose={() => setHasHelp(false)} />
      </div>
      <PrintCopy pick={pick} onLines={setLines} />
      <ScrollMemory />
    </Theme>
  );
}
