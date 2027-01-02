import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import {
  Button,
  Dropdown,
  EmptyState,
  Icon,
  IconButton,
  Input,
  SegmentedControl,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { ItemCard } from '../composites/ItemCard';
import { Key } from '../composites/Key';
import { Pill } from '../composites/Pill';
import { Tile } from '../composites/Tile';
import { troubleWords, useBoard } from '../composites/trouble';
import { useAddress } from '../composites/useAddress';
import { useTitle } from '../composites/useTitle';
import { useVault } from '../composites/useVault';
import { useWide } from '../composites/useWide';
import { plural } from '../composites/words';
import type { ItemKind, ItemSummary } from '../vault';

const KINDS: { value: ItemKind; label: string }[] = [
  { value: 'login', label: 'Logins' },
  { value: 'card', label: 'Cards' },
  { value: 'note', label: 'Notes' },
  { value: 'passkey', label: 'Passkeys' },
];
/** The folder the household shares, which cuts across the others. */
const HOUSEHOLD = 'Household';

const underOf = (item: ItemSummary) =>
  item.kind === 'login'
    ? item.user
    : item.kind === 'card'
      ? `Card, ${item.bank}, ending ${item.ending}`
      : item.kind === 'note'
        ? `Note, ${item.about}`
        : `Passkey, made on ${item.madeOn}`;

/** Names, sites, usernames, folders and tags: nothing secret is searched. */
const textOf = (item: ItemSummary) =>
  [
    item.name,
    item.folder,
    ...item.tags,
    underOf(item),
    'site' in item ? item.site : '',
  ]
    .join(' ')
    .toLowerCase();

const isIn = (item: ItemSummary, folder: string) =>
  folder === HOUSEHOLD ? item.isHousehold : item.folder === folder;

function Row({
  item,
  to,
  isOpen,
  staysPut,
}: {
  item: ItemSummary;
  to: { pathname: string; search: string };
  isOpen: boolean;
  /** Beside the open item the list keeps its place. */
  staysPut: boolean;
}) {
  const { copySecret, shares } = useVault();
  const { hangingOf } = useBoard();
  const hanging = hangingOf(item.id);
  const isShared =
    item.isHousehold || shares.some(share => share.itemId === item.id);
  return (
    <li className={isOpen ? 'row is-open' : 'row'}>
      <Tile item={item} />
      <div className="row-words">
        <div className="row-name">
          <Link
            to={to}
            preventScrollReset={staysPut}
            aria-current={isOpen ? 'true' : undefined}
          >
            {item.name}
          </Link>
          {item.isFavorite && (
            <Icon name="star" size="small" className="row-star" />
          )}
          {item.isFavorite && <span className="is-sr-only">, favorite</span>}
          {isShared && (
            <Icon name="user-group" size="small" className="is-quiet" />
          )}
          {isShared && <span className="is-sr-only">, shared</span>}
        </div>
        <div className="row-under">{underOf(item)}</div>
      </div>
      {hanging?.trouble && (
        <Pill
          tone={hanging.trouble.kind === 'old' ? 'old' : 'bad'}
          icon={
            hanging.trouble.kind === 'old'
              ? 'hourglass-half'
              : 'triangle-exclamation'
          }
          className="row-trouble"
        >
          {troubleWords(hanging.trouble)}
        </Pill>
      )}
      {item.kind === 'login' && (
        <Key
          shape={item.key}
          metal={hanging?.metal}
          length="4.625rem"
          isFlat
          className="row-key"
        />
      )}
      {item.kind === 'passkey' && (
        <Key
          shape={{ cut: item.id, cuts: 9 }}
          metal="steel"
          length="4.625rem"
          isFlat
          className="row-key"
        />
      )}
      {item.kind === 'login' ? (
        <IconButton
          icon="copy"
          color="ghost"
          aria-label={`Copy the password for ${item.name}`}
          onClick={() =>
            void copySecret(`${item.name}’s password`, item.id, 'password')
          }
        />
      ) : (
        <Icon name="chevron-right" size="small" className="row-more" />
      )}
    </li>
  );
}

export function VaultPage() {
  const { items } = useVault();
  const isWide = useWide();
  const { id } = useParams();
  const [held, change, addressWith] = useAddress('q', 'kind', 'folder');
  const { q: search, folder } = held;
  const kind = held.kind || 'all';
  const query = addressWith({});

  const sorted = useMemo(
    () => [...items].sort((a, b) => a.name.localeCompare(b.name)),
    [items]
  );
  const shown = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return sorted.filter(
      item =>
        (kind === 'all' || item.kind === kind) &&
        (!folder || isIn(item, folder)) &&
        words.every(word => textOf(item).includes(word))
    );
  }, [sorted, search, kind, folder]);
  const isNarrowed = Boolean(search.trim() || folder || kind !== 'all');
  const found = `${shown.length} found${folder ? ` in ${folder}` : ''}`;
  // As the vault keeps them, so the one that opens first stays the first.
  const favorites = items.filter(item => item.isFavorite);
  const rest = sorted.filter(item => !item.isFavorite);

  const first = isNarrowed ? shown[0] : (favorites[0] ?? sorted[0]);
  const open = id ? items.find(item => item.id === id) : isWide && first;
  useTitle(id ? (open ? open.name : 'Not in the vault') : 'Vault');

  const rows = (some: ItemSummary[]) =>
    some.map(item => (
      <Row
        key={item.id}
        item={item}
        to={{ pathname: `/items/${item.id}`, search: query }}
        isOpen={open ? open.id === item.id : false}
        staysPut={isWide}
      />
    ));
  const back = { pathname: '/', search: query };

  const gone = (
    <EmptyState
      icon={<Icon name="key" />}
      title="That isn’t in the vault"
      titleAs={isWide ? 'h2' : 'h1'}
      description="It may have been deleted, or the address is wrong."
    >
      <Button as={Link} to={back}>
        Back to the list
      </Button>
    </EmptyState>
  );
  if (id && !isWide)
    return (
      <div className="item-page">
        <Link to={back} className="back-link">
          <Icon name="chevron-left" size="small" />
          Vault
        </Link>
        {open ? <ItemCard key={open.id} item={open} titleAs="h1" /> : gone}
      </div>
    );

  const folders = [...new Set(items.map(item => item.folder))].sort();
  return (
    <div className="vault">
      <div className="vault-list">
        <div className="page-head">
          <Title as="h1" textSize="3" mb="0">
            {items.length} {plural(items.length, 'thing')} kept
          </Title>
          <Button as={Link} to="/items/new" color="primary">
            <Icon name="plus" size="small" />
            <Span>Add</Span>
          </Button>
        </div>
        <div className="vault-tools">
          <Input
            type="search"
            value={search}
            onChange={event => change({ q: event.target.value })}
            placeholder="Search names, sites and tags"
            aria-label="Search names, sites and tags"
            iconLeftName="magnifying-glass"
            autoComplete="off"
            fieldClassName="vault-search"
          />
          <Dropdown
            right
            label={
              <>
                <Icon name="folder" size="small" />
                <span className="folder-name">{folder || 'All folders'}</span>
              </>
            }
          >
            {['', ...folders, HOUSEHOLD].map(name => (
              <Dropdown.Item
                key={name}
                as="button"
                active={folder === name}
                onClick={() => change({ folder: name })}
              >
                <span className="folder-choice">
                  {name || 'All folders'}
                  <Span className="is-quiet">
                    {name
                      ? items.filter(item => isIn(item, name)).length
                      : items.length}
                  </Span>
                </span>
              </Dropdown.Item>
            ))}
          </Dropdown>
        </div>
        <SegmentedControl
          aria-label="Kind of thing"
          value={kind}
          onChange={value => change({ kind: value === 'all' ? '' : value })}
          color="primary"
          className="kinds"
        >
          {[{ value: 'all', label: 'All' }, ...KINDS].map(each => (
            <SegmentedControl.Segment key={each.value} value={each.value}>
              {each.label}
              <span className="kind-count">
                {each.value === 'all'
                  ? items.length
                  : items.filter(item => item.kind === each.value).length}
              </span>
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
        <p className="is-sr-only" role="status">
          {isNarrowed ? found : ''}
        </p>
        {isNarrowed ? (
          shown.length > 0 ? (
            <>
              <h2 className="list-title">{found}</h2>
              <ul className="rows">{rows(shown)}</ul>
            </>
          ) : (
            <EmptyState
              icon={<Icon name="magnifying-glass" />}
              title="Nothing like that"
              titleAs="h2"
              description="We look at names, sites, usernames, folders and tags, never inside a secret."
            >
              <Button onClick={() => change({ q: '', kind: '', folder: '' })}>
                Show everything
              </Button>
            </EmptyState>
          )
        ) : (
          <>
            {favorites.length > 0 && (
              <>
                <h2 className="list-title">Favorites</h2>
                <ul className="rows">{rows(favorites)}</ul>
              </>
            )}
            {rest.length > 0 && (
              <>
                <h2 className="list-title">Everything else, A to Z</h2>
                <ul className="rows">{rows(rest)}</ul>
              </>
            )}
          </>
        )}
      </div>
      {isWide && (open || id) && (
        <div className="vault-open">
          {open ? <ItemCard key={open.id} item={open} titleAs="h2" /> : gone}
        </div>
      )}
    </div>
  );
}
