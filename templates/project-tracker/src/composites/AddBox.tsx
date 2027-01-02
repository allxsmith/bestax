import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type UIEvent,
} from 'react';
import { useNavigate } from 'react-router';
import { Command, Icon, Kbd } from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import { LONGEST, parse, soundsLike, type Parsed } from '../parse';
import { areaOf, daysIn, layShelf, personOf, shelfOf } from '../reading';
import { useWork } from '../work';
import { firstName, longDay, many } from '../write';
import { Spine } from './Book';
import { Strip, VIEWS } from './Page';
import { PAGES } from './places';

const ADD = 'add';
/** Comes before a line that didn't go, in the value of its item. */
const AGAIN = 'again:';

/** One box that finds what's there, or adds what isn't from a typed line. */
export function AddBox({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  const navigate = useNavigate();
  const { board, send } = useWork();
  const [line, setLine] = useState('');
  const [scrolled, setScrolled] = useState(0);
  // Shift is only on the key press, and the choice comes after it.
  const isStayingRef = useRef(false);
  // The lines that are on their way.
  const addingRef = useRef(new Set<string>());
  // Lines that didn't go, and had another in their place by then.
  const [unsent, setUnsent] = useState<string[]>([]);
  const lineRef = useRef(line);
  useEffect(() => {
    lineRef.current = line;
  }, [line]);
  const parsed = parse(board, line);
  const { draft } = parsed;
  const isNew = draft.title !== '';
  const found = isNew
    ? soundsLike(board, draft.title, parsed.isDetailed ? 2 : 5)
    : [];

  const close = () => {
    onOpenChange(false);
    setLine('');
    setScrolled(0);
  };
  const pick = async (value: string) => {
    const isStaying = isStayingRef.current;
    isStayingRef.current = false;
    const adding = addingRef.current;
    if (value.startsWith(AGAIN)) {
      // The line it takes the place of waits there instead.
      const back = value.slice(AGAIN.length);
      const isKept = isNew && line !== back && !adding.has(line);
      setUnsent(was => [
        ...was.filter(each => each !== back && each !== line),
        ...(isKept ? [line] : []),
      ]);
      setLine(back);
      return;
    }
    // A second press while a line is on its way adds nothing.
    if (isNew ? adding.has(line) : adding.size) return;
    // Shift and Enter adds the line, whatever is picked under it.
    if (value !== ADD && !(isStaying && isNew)) {
      close();
      void navigate(value);
      return;
    }
    adding.add(line);
    if (isStaying) {
      setLine('');
      setScrolled(0);
    }
    const on = shelfOf(board, draft.shelf);
    let n = 0;
    const went = await send(
      async to => {
        n = await to.save(draft);
      },
      `${draft.title} is added, ${on ? `on the ${on.name.toLowerCase()}` : 'waiting to be planned'}.`
    );
    adding.delete(line);
    const now = lineRef.current;
    if (!went) {
      // It comes back, or waits under the line that has taken its place.
      if (!now) setLine(line);
      else if (now !== line)
        setUnsent(was => [...was.filter(each => each !== line), line]);
      return;
    }
    setUnsent(was => was.filter(each => each !== line));
    // Nobody is moved on from another line, or once the box is closed.
    if (isStaying || now !== line) return;
    close();
    void navigate(`/things/${n}`);
  };

  const add = isNew ? (
    <Command.Item
      key={ADD}
      value={ADD}
      className={parsed.isDetailed ? 'add-new' : 'add-plain'}
      icon={parsed.isDetailed ? undefined : <Icon name="plus" size="small" />}
    >
      {parsed.isDetailed ? (
        <NewBook parsed={parsed} />
      ) : (
        <>Add “{draft.title}”</>
      )}
    </Command.Item>
  ) : null;
  const again = unsent.length ? (
    <Command.Group key="again" label="Didn’t go">
      {unsent.map(each => (
        <Command.Item
          key={each}
          value={`${AGAIN}${each}`}
          icon={<Icon name="rotate-left" size="small" />}
        >
          {each}
        </Command.Item>
      ))}
    </Command.Group>
  ) : null;
  const here = found.length ? (
    <Command.Group key="here" label="Already here">
      {found.map(thing => (
        <Found key={thing.n} thing={thing} />
      ))}
    </Command.Group>
  ) : null;

  return (
    <Command.Dialog
      className="add-box"
      label="Find something, or add it"
      query={line}
      onQueryChange={setLine}
      shortcut="mod+k"
      portal
      closeOnSelect={false}
      open={isOpen}
      onOpenChange={next => (next ? onOpenChange(true) : close())}
      onSelect={value => void pick(value)}
    >
      <div className="add-line">
        <span className="add-marks" aria-hidden="true">
          <span style={{ transform: `translateX(${-scrolled}px)` }}>
            {parsed.pieces.map(({ text, isRead }, index) =>
              isRead ? <mark key={index}>{text}</mark> : text
            )}
          </span>
        </span>
        <Command.Input
          iconLeftName={parsed.isDetailed ? 'plus' : 'magnifying-glass'}
          maxLength={LONGEST}
          placeholder="Varnish the oars 2 days Tobiah by Jun 2"
          onScroll={(event: UIEvent<HTMLInputElement>) =>
            setScrolled(event.currentTarget.scrollLeft)
          }
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === 'Enter') isStayingRef.current = event.shiftKey;
          }}
        />
      </div>
      <Command.List>
        {isNew
          ? // A line that says how long or who is something new. A bare word is
            // more likely a search.
            parsed.isDetailed
            ? [add, here, again]
            : [here, add, again]
          : [
              again,
              <Command.Group key="to" label="Go to">
                {[
                  ...VIEWS.map(([to, name]) => ({ to, name })),
                  ...PAGES.slice(1),
                ].map(({ to, name }) => (
                  <Command.Item key={to} value={to}>
                    {name}
                  </Command.Item>
                ))}
              </Command.Group>,
            ]}
      </Command.List>
      <div className="add-foot">
        <span>
          <Kbd label="Enter">↵</Kbd>{' '}
          {isNew && parsed.isDetailed ? 'Add it' : 'Choose'}
        </span>
        {isNew ? <span>Shift Enter: add and write another</span> : null}
        <span className="add-close">Esc closes</span>
      </div>
    </Command.Dialog>
  );
}

const Found = ({ thing }: { thing: Thing }) => {
  const { board } = useWork();
  return (
    <Command.Item
      value={`/things/${thing.n}`}
      icon={<Strip thing={thing} />}
      hint={firstName(personOf(board, thing.who).name)}
    >
      {thing.title}
    </Command.Item>
  );
};

/** What the line came to, and the book it makes. */
function NewBook({ parsed: { draft } }: { parsed: Parsed }) {
  const { board } = useWork();
  const shelf = shelfOf(board, draft.shelf);
  const thing: Thing = {
    ...draft,
    n: Math.max(...board.things.map(({ n }) => n)) + 1,
    did: 0,
    stage: 'todo',
    after: [],
  };
  const over = shelf
    ? layShelf(board, shelf).total +
      daysIn([thing]) -
      layShelf(board, shelf).room
    : 0;
  const facts = [
    ['What', draft.title],
    ['Size', many(draft.days, 'day')],
    ['Who', personOf(board, draft.who).name],
    ['Due', draft.due ? longDay(draft.due) : 'No date yet'],
    [
      'Goes on',
      shelf
        ? `${shelf.name}, ${over > 0 ? `${many(over, 'day')} over then` : 'which has room'}`
        : 'Nothing yet. It waits to be planned',
    ],
    ['Part of', areaOf(board, draft.area).name],
  ];
  return (
    <span className="add-book">
      <span className="add-picture" inert>
        <Spine
          thing={thing}
          unit={Math.min(26, 120 / draft.days)}
          height={210}
          tabIndex={-1}
        />
      </span>
      <span className="add-facts">
        {facts.map(([name, value]) => (
          <span key={name} className="add-fact">
            <span className="is-quiet">{name} </span>
            <span>{value}</span>
          </span>
        ))}
      </span>
    </span>
  );
}
