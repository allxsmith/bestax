import { useEffect, useRef, useState, type Ref } from 'react';
import {
  Link,
  NavigationType,
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from 'react-router';
import {
  Autocomplete,
  Column,
  Columns,
  EmptyState,
  Icon,
  Pagination,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Taginput,
} from '@allxsmith/bestax-bulma';
import { Bars } from '../blocks/message-feed';
import { useTeam } from '../blocks/scripted-team';
import { Face } from '../composites/Face';
import { FileTile } from '../composites/FileTile';
import { TeamPage } from '../composites/TeamPage';
import { addressOf, useHumbrook } from '../composites/humbrook';
import {
  useChannelName,
  useChannels,
  useFindables,
  type Found,
} from '../composites/useTeamData';
import { useWidth } from '../composites/useWidth';
import { capital, listed } from '../composites/words';
import { BOARD } from '../data/board';
import { TEAMMATES } from '../data/script';
import {
  alsoFor,
  findIn,
  marked,
  type FindKind,
  type Hit,
} from '../data/search';

const KINDS: { id: FindKind | 'all'; name: string }[] = [
  { id: 'all', name: 'Everything' },
  { id: 'message', name: 'Messages' },
  { id: 'said', name: 'Said in calls' },
  { id: 'file', name: 'Files' },
  { id: 'person', name: 'People' },
];

const ON_A_PAGE = 8;

/** How long after a key the address takes the words, in milliseconds. */
const SETTLES = 250;

const YOU = 'You';

function HitRow({ hit: { item, words } }: { hit: Hit<Found> }) {
  const isSaid = item.kind === 'said';
  const text = marked(item.text, words).map(({ text, isFound }, index) =>
    isFound ? <mark key={index}>{text}</mark> : text
  );
  return (
    <li>
      <Link
        className="hit"
        to={item.to}
        state={item.kind === 'person' ? { isWriting: true } : undefined}
      >
        {item.icon ? (
          <FileTile icon={item.icon} picture={item.picture} />
        ) : (
          <Face id={item.who} />
        )}
        <span className="hit-words">
          <span className={isSaid ? 'hit-voice' : undefined}>
            {isSaid ? <>“{text}”</> : text}
          </span>
          <Span className="is-quiet" textSize="7">
            {isSaid && (
              <Span className="live-now" mr="2">
                <Bars />
                <Span>Said in a call</Span>
              </Span>
            )}
            {item.where}
          </Span>
        </span>
        <Icon name="arrow-right" size="small" />
      </Link>
    </li>
  );
}

/** One search, from what the address asks for. */
function Searching() {
  const navigate = useNavigate();
  const isPhone = useWidth() === 'phone';
  const { me } = useTeam();
  const { person } = useHumbrook();
  const channels = useChannels();
  const nameOf = useChannelName();
  const items = useFindables();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const boxRef = useRef<HTMLInputElement>(null);
  const foundRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => boxRef.current?.focus(), []);

  const set = (changes: Record<string, string | string[]>) =>
    setParams(
      now => {
        const next = new URLSearchParams(now);
        next.delete('page');
        for (const [name, value] of Object.entries(changes)) {
          next.delete(name);
          for (const one of [value].flat()) if (one) next.append(name, one);
        }
        return next;
      },
      { replace: true }
    );
  // The address follows the box once the keys rest, for a reload and for Back.
  const asked = params.get('q') ?? '';
  useEffect(() => {
    if (query === asked) return;
    const timer = setTimeout(() => set({ q: query }), SETTLES);
    return () => clearTimeout(timer);
    // A filter picked meanwhile starts the wait again, so the words join it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, asked, params]);

  const from = params.getAll('from').filter(id => person(id));
  const place = params.get('in') ?? '';
  const kind = KINDS.find(({ id }) => id === params.get('kind'))?.id ?? 'all';
  const firstOf = (id: string) => (id === me ? YOU : (person(id)?.first ?? id));
  const everyone = [me, ...TEAMMATES.map(({ id }) => id)];

  const hits = findIn(
    items.filter(
      item =>
        (!from.length || (item.kind !== 'person' && from.includes(item.who))) &&
        (!place || item.channel === place)
    ),
    query
  );
  const count = (of: FindKind | 'all') =>
    of === 'all'
      ? hits.length
      : hits.filter(({ item }) => item.kind === of).length;
  const shown = hits.filter(({ item }) => kind === 'all' || item.kind === kind);
  const pages = Math.max(1, Math.ceil(shown.length / ON_A_PAGE));
  const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1));
  const also = alsoFor(shown, query);

  // Names to go straight to, under the box.
  const typed = query.trim().toLowerCase();
  const names =
    typed.length < 2
      ? []
      : [
          ...TEAMMATES.map(({ id, name }) => ({
            value: addressOf(`dm-${id}`),
            label: name,
          })),
          ...channels
            .filter(({ id }) => !id.startsWith('dm-'))
            .map(({ id, name }) => ({ value: addressOf(id), label: name })),
        ]
          .filter(({ label }) =>
            label
              .toLowerCase()
              .split(' ')
              .some(word => word.startsWith(typed))
          )
          .slice(0, 5);

  return (
    <TeamPage
      icon="magnifying-glass"
      name="Search"
      about={
        isPhone
          ? 'Everything said and shared'
          : 'Messages, what was said in calls, files and people'
      }
    >
      <div className="search">
        <div className="search-box">
          <Icon name="magnifying-glass" />
          <Autocomplete
            ref={boxRef as Ref<HTMLInputElement>}
            aria-label="Search everything"
            placeholder="What was it about?"
            size="medium"
            clearable
            value={query}
            onInput={setQuery}
            data={names}
            onSelect={item => {
              if (item && typeof item !== 'string') void navigate(item.value);
            }}
            itemTemplate={item => (
              <>
                Go to{' '}
                <Strong>{typeof item === 'string' ? item : item.label}</Strong>
              </>
            )}
          />
        </div>
        {isPhone ? (
          <Select
            label="Show"
            isFullwidth
            value={kind}
            onChange={event => set({ kind: event.target.value })}
          >
            {KINDS.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}, {count(id)}
              </option>
            ))}
          </Select>
        ) : (
          <SegmentedControl
            className="pills"
            aria-label="Show"
            size="small"
            value={kind}
            onChange={next => set({ kind: next === 'all' ? '' : next })}
          >
            {KINDS.map(({ id, name }) => (
              <SegmentedControl.Segment key={id} value={id}>
                {name} {count(id)}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        )}
        <Columns mb="0" gap="3">
          <Column>
            <Taginput
              label="From"
              placeholder={from.length ? 'Add someone' : 'Anyone'}
              data={everyone.map(firstOf)}
              value={from.map(firstOf)}
              allowNew={false}
              openOnFocus
              onChange={tags => {
                const names = tags.map(tag =>
                  typeof tag === 'string' ? tag : String(tag.label)
                );
                set({
                  from: everyone.filter(id => names.includes(firstOf(id))),
                });
              }}
            />
          </Column>
          <Column size="one-third">
            <Select
              label="In"
              isFullwidth
              value={place}
              onChange={event => set({ in: event.target.value })}
            >
              <option value="">Anywhere</option>
              {[...channels.map(({ id }) => id), BOARD].map(id => (
                <option key={id} value={id}>
                  {capital(nameOf(id))}
                </option>
              ))}
            </Select>
          </Column>
        </Columns>
        {typed ? (
          <>
            <p
              ref={foundRef}
              tabIndex={-1}
              className="is-quiet search-count"
              role="status"
            >
              {shown.length} found.
              {also.length > 0 && ` Also looked for ${listed(also)}.`}
            </p>
            {shown.length ? (
              <ul className="hits">
                {shown
                  .slice((page - 1) * ON_A_PAGE, page * ON_A_PAGE)
                  .map(hit => (
                    <HitRow key={`${hit.item.kind}-${hit.item.id}`} hit={hit} />
                  ))}
              </ul>
            ) : (
              <EmptyState
                icon={<Icon name="magnifying-glass" size="large" />}
                title="Nobody has said that"
                titleAs="h2"
                description="Try fewer words, or take a filter off."
              />
            )}
            {pages > 1 && (
              <Pagination
                align="centered"
                size="small"
                aria-label="Pages of results"
                total={pages}
                current={page}
                onPageChange={next => {
                  setParams(
                    now => {
                      const all = new URLSearchParams(now);
                      all.set('page', String(next));
                      return all;
                    },
                    { replace: true }
                  );
                  foundRef.current?.scrollIntoView({ block: 'center' });
                  foundRef.current?.focus({ preventScroll: true });
                }}
              />
            )}
          </>
        ) : (
          <EmptyState
            icon={<Icon name="magnifying-glass" size="large" />}
            title="Search in your own words"
            titleAs="h2"
            description="“How heavy is it” finds what was said of the weight, in messages, calls and files."
          />
        )}
      </div>
    </TeamPage>
  );
}

/** A search asked for again, from the command menu or by Back, starts afresh. */
export function Search() {
  const { key, state } = useLocation();
  const isBack = useNavigationType() === NavigationType.Pop;
  const isAsked = Boolean((state as { isAsked?: boolean } | null)?.isAsked);
  const [search, setSearch] = useState(key);
  if ((isAsked || isBack) && search !== key) setSearch(key);
  return <Searching key={search} />;
}
