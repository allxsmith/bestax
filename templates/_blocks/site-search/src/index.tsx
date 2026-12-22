/**
 * A search over a site's own pages. `SiteSearch` wraps the site and holds
 * the dialog, which opens from any `SearchButton` inside it or with ⌘K or
 * Ctrl K: results in groups, the match marked, and what to try when nothing
 * matches. `searchEntries` and `Marked` are the search and the marking on
 * their own, for a results page.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './site-search.css';
import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  Button,
  Buttons,
  Command,
  Flex,
  Icon,
  IconButton,
  Kbd,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import {
  searchEntries,
  termsOf,
  type SearchEntry,
  type SearchHit,
} from './search';

export { searchEntries, type SearchEntry, type SearchHit } from './search';

interface SiteSearchState {
  /** Opens the dialog, with a search already in it if given one. */
  open: (query?: string) => void;
}

const SiteSearchContext = createContext<SiteSearchState | null>(null);

/** Opens the site's search from anywhere inside `SiteSearch`. */
export function useSiteSearch(): SiteSearchState {
  const search = useContext(SiteSearchContext);
  if (!search) throw new Error('useSiteSearch needs a SiteSearch around it.');
  return search;
}

/** Words with every match of the query marked. */
export function Marked({ text, query }: { text: string; query: string }) {
  const terms = termsOf(query);
  if (!terms.length) return <>{text}</>;
  // The longest first, so "retry" wins over "re" where both start.
  const words = terms
    .sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    // A term has straight apostrophes, and the words may have curly ones.
    .map(word => word.replace(/'/g, "['‘’]"));
  return (
    <>
      {text.split(new RegExp(`(${words.join('|')})`, 'gi')).map((part, at) =>
        // Split keeps what it split on at every odd place.
        at % 2 ? (
          <mark key={at} className="site-search-match">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
}

const onApple =
  typeof navigator !== 'undefined' &&
  /mac|iphone|ipad/i.test(navigator.userAgent);

/** The keys that open the search, as the reader's keyboard names them. */
export function SearchKeys() {
  return (
    <Kbd.Group>
      {onApple ? <Kbd label="Command">⌘</Kbd> : <Kbd>Ctrl</Kbd>}
      <Kbd>K</Kbd>
    </Kbd.Group>
  );
}

/**
 * The button that opens the search: drawn as a field with the shortcut at
 * its end, or `compact`, an icon for a phone's navbar.
 */
export function SearchButton({
  label = 'Search',
  compact,
  size,
  isFullwidth,
}: {
  label?: string;
  compact?: boolean;
  /** `medium` is a page's own search, such as in a hero. */
  size?: 'medium';
  isFullwidth?: boolean;
}) {
  const { open } = useSiteSearch();
  if (compact) {
    return (
      <IconButton
        icon={<Icon name="magnifying-glass" />}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => open()}
      />
    );
  }
  return (
    <Button
      size={size}
      isFullwidth={isFullwidth}
      className="site-search-button"
      aria-haspopup="dialog"
      aria-keyshortcuts="Meta+K Control+K"
      onClick={() => open()}
    >
      <Icon name="magnifying-glass" />
      <Span mr="auto" pr="5">
        {label}
      </Span>
      <SearchKeys />
    </Button>
  );
}

function Results({
  hits,
  query,
  suggested,
}: {
  hits: SearchHit[];
  query: string;
  suggested: string;
}) {
  const groups = query
    ? [...new Set(hits.map(hit => hit.entry.group))]
    : [suggested];
  return (
    <Command.List>
      {groups.map(group => (
        <Command.Group key={group} label={group}>
          {hits
            .filter(hit => !query || hit.entry.group === group)
            .map(({ entry, text }) => (
              <Command.Item
                key={entry.to}
                value={entry.to}
                icon={<Icon name={entry.icon ?? 'file-lines'} />}
                hint={entry.hint}
                description={text && <Marked text={text} query={query} />}
              >
                <Span textWeight="medium">
                  <Marked text={entry.title} query={query} />
                </Span>
              </Command.Item>
            ))}
        </Command.Group>
      ))}
    </Command.List>
  );
}

export function SiteSearch({
  entries,
  label = 'Search',
  placeholder = label,
  suggested,
  suggestedLabel = 'Start here',
  tries = [],
  help,
  children,
}: {
  entries: SearchEntry[];
  /** Names the dialog and its field for a screen reader. */
  label?: string;
  placeholder?: string;
  /** The addresses of the entries it shows before anything is typed. */
  suggested?: string[];
  suggestedLabel?: string;
  /** Searches to offer when nothing matches. */
  tries?: string[];
  /** Under them, such as a link to ask a person. */
  help?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [isOpen, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  // Any way to another page closes it: a result, a link in `help`, Back.
  const { key } = useLocation();
  const [openedAt, setOpenedAt] = useState(key);
  if (key !== openedAt) {
    setOpenedAt(key);
    setOpen(false);
  }
  const typed = query.trim();
  const hits = useMemo(
    () =>
      typed
        ? searchEntries(entries, typed)
        : (suggested ?? []).flatMap(to => {
            const entry = entries.find(each => each.to === to);
            return entry ? [{ entry, text: entry.text }] : [];
          }),
    [entries, suggested, typed]
  );
  const state = useMemo(
    () => ({
      open: (start = '') => {
        setQuery(start);
        setOpen(true);
      },
    }),
    []
  );
  return (
    <SiteSearchContext.Provider value={state}>
      {children}
      <Command.Dialog
        className="site-search"
        label={label}
        shortcut="mod+k"
        portal
        open={isOpen}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        onSelect={to => void navigate(to)}
      >
        <Command.Input ref={inputRef} placeholder={placeholder} size="medium" />
        {hits.length > 0 && (
          <Results hits={hits} query={typed} suggested={suggestedLabel} />
        )}
        {typed && !hits.length && (
          <>
            <Command.Empty>
              <Paragraph textWeight="semibold" textSize="5">
                Nothing matches “{typed}”
              </Paragraph>
              <Paragraph>
                Try a shorter word
                {tries.length > 0 && ', or one of these'}.
              </Paragraph>
            </Command.Empty>
            {(tries.length > 0 || help) && (
              <Flex flexDirection="column" alignItems="center" gap="3" pb="4">
                {tries.length > 0 && (
                  <Buttons isCentered>
                    {tries.map(each => (
                      <Button
                        key={each}
                        size="small"
                        isRounded
                        onClick={() => {
                          setQuery(each);
                          // This button goes once there are results.
                          inputRef.current?.focus();
                        }}
                      >
                        {each}
                      </Button>
                    ))}
                  </Buttons>
                )}
                {help}
              </Flex>
            )}
          </>
        )}
        <Flex
          alignItems="center"
          gap="4"
          px="3"
          py="2"
          textSize="7"
          textColor="grey"
          visibilityMobile="hidden"
          aria-hidden="true"
        >
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move
          </span>
          <span>
            <Kbd>↵</Kbd> to open
          </span>
          <span>
            <Kbd>esc</Kbd> to close
          </span>
        </Flex>
      </Command.Dialog>
    </SiteSearchContext.Provider>
  );
}
