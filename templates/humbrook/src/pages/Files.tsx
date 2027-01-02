import { useState } from 'react';
import { Link } from 'react-router';
import {
  Button,
  EmptyState,
  Flex,
  Icon,
  Input,
  Pagination,
  Select,
  Sidebar,
  Span,
  Title,
  TreeView,
} from '@allxsmith/bestax-bulma';
import { useMyTimeZone, useTeam } from '../blocks/scripted-team';
import { Face } from '../composites/Face';
import { FileTile } from '../composites/FileTile';
import { TeamPage } from '../composites/TeamPage';
import { useHumbrook } from '../composites/humbrook';
import { useAsked } from '../composites/useAsked';
import {
  useChannelName,
  useChannels,
  useFiles,
  type FileKind,
  type SharedFile,
} from '../composites/useTeamData';
import { useWidth } from '../composites/useWidth';
import { capital, whenSaid } from '../composites/words';
import { BOARD } from '../data/board';
import { directWith } from '../data/direct';

const KINDS: { id: FileKind; name: string; icon: string }[] = [
  { id: 'document', name: 'Documents', icon: 'file-lines' },
  { id: 'picture', name: 'Pictures', icon: 'image' },
  { id: 'table', name: 'Code and tables', icon: 'table' },
];

const ON_A_PAGE = 10;

const SORTS: Record<
  string,
  { name: string; sort: (a: SharedFile, b: SharedFile) => number }
> = {
  newest: { name: 'Newest first', sort: (a, b) => b.at - a.at },
  oldest: { name: 'Oldest first', sort: (a, b) => a.at - b.at },
  name: { name: 'By name', sort: (a, b) => a.name.localeCompare(b.name) },
  largest: { name: 'Largest first', sort: (a, b) => b.size - a.size },
};

const ALL = 'all';

/** A picture has no name but what it shows, so it goes by how that begins. */
const titleOf = ({ kind, name }: SharedFile) =>
  kind === 'picture' ? name.split(',')[0] : name;

/** Everything shared, by where it was shared and what kind of thing it is. */
export function Files() {
  const { getTime, me } = useTeam();
  const { person } = useHumbrook();
  const files = useFiles();
  const channels = useChannels();
  const nameOf = useChannelName();
  const timeZone = useMyTimeZone();
  const width = useWidth();
  const isWide = width === 'wide';
  const isPhone = width === 'phone';
  const { asked: params, ask, settle } = useAsked();
  const [isChoosing, setIsChoosing] = useState(false);
  const name = params.get('name') ?? '';
  const order = params.get('sort') ?? '';
  const sort = Object.hasOwn(SORTS, order) ? order : 'newest';
  const page = Math.max(1, Number(params.get('page')) || 1);

  // Anything asked anew starts at its first page.
  const set = (changes: Record<string, string>) =>
    ask({ page: '', ...changes });

  // A branch of the tree: everything, a channel, or one kind in either.
  const asked = params.get('in') ?? ALL;
  const [place, kind] = asked.split('/');
  const isIn = (file: SharedFile, place: string, kind?: string) =>
    (place === ALL || file.channel === place) && (!kind || file.kind === kind);
  const count = (place: string, kind?: string) =>
    files.filter(file => isIn(file, place, kind)).length;

  const places = [
    { id: ALL, name: 'Everything', icon: 'folder-open' },
    ...channels.map(({ id, icon }) => ({
      id,
      name: directWith(id)
        ? `${person(directWith(id) ?? '')?.first} and you`
        : nameOf(id),
      icon,
    })),
    { id: BOARD, name: 'Noticeboard', icon: 'thumbtack' },
  ].filter(({ id }) => id === ALL || count(id) > 0);
  const label = (name: string, count: number) => (
    <span className="files-branch">
      <span>{name}</span>
      <Span className="is-quiet" textSize="7">
        {count}
      </Span>
    </span>
  );

  const tree = (
    <TreeView
      aria-label="Where files were shared"
      selectionMode="single"
      selected={asked}
      onSelectedChange={next => set({ in: next === ALL ? '' : (next ?? '') })}
      defaultExpanded={[place]}
    >
      {places.map(({ id, name, icon }) => (
        <TreeView.Item
          key={id}
          value={id}
          label={label(name, count(id))}
          icon={<Icon name={icon} size="small" />}
        >
          {KINDS.filter(({ id: kind }) => count(id, kind) > 0).map(
            ({ id: kind, name, icon }) => (
              <TreeView.Item
                key={kind}
                value={`${id}/${kind}`}
                label={label(name, count(id, kind))}
                icon={<Icon name={icon} size="small" />}
              />
            )
          )}
        </TreeView.Item>
      ))}
    </TreeView>
  );

  const words = name.trim().toLowerCase();
  const found = files
    .filter(
      file => isIn(file, place, kind) && file.name.toLowerCase().includes(words)
    )
    .sort(SORTS[sort].sort);
  const pages = Math.max(1, Math.ceil(found.length / ON_A_PAGE));
  const at = Math.min(page, pages);
  const placeName = places.find(({ id }) => id === place)?.name ?? 'Nothing';
  const kindName = KINDS.find(({ id }) => id === kind)?.name;
  const heading = kindName
    ? `${placeName}, ${kindName.toLowerCase()}`
    : placeName;

  return (
    <TeamPage
      icon="folder-open"
      name="Files"
      about={`Everything Marrowby has shared${isPhone ? '' : ', and where it was shared'}`}
      aside={isWide ? <aside className="files-tree">{tree}</aside> : undefined}
    >
      <Flex gap="1.5" flexWrap="wrap" alignItems="center" mb="3">
        <Title as="h2" className="files-heading" textSize="5" mb="0">
          {heading}{' '}
          <Span className="is-quiet" textWeight="normal">
            {found.length}
          </Span>
        </Title>
        {!isWide && (
          <Button onClick={() => setIsChoosing(true)}>
            <Icon name="folder-tree" />
            <Span>Choose where</Span>
          </Button>
        )}
        <div className="files-find">
          <Input
            iconLeft={<Icon name="magnifying-glass" />}
            type="search"
            aria-label="Find a file by name"
            placeholder="Find a file"
            value={name}
            onChange={event => set({ name: event.target.value })}
          />
        </div>
        <Select
          aria-label="Order"
          value={sort}
          onChange={event => set({ sort: event.target.value })}
        >
          {Object.entries(SORTS).map(([id, { name }]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </Flex>
      {found.length ? (
        <ul className="hits" onClickCapture={settle}>
          {found.slice((at - 1) * ON_A_PAGE, at * ON_A_PAGE).map(file => {
            const who = file.who === me ? 'You' : person(file.who)?.first;
            const when = whenSaid(file.at, getTime(), timeZone);
            return (
              <li key={file.id}>
                <Link className="hit file-row" to={file.to}>
                  <FileTile icon={file.icon} picture={file.picture} />
                  <span className="hit-words">
                    <Span textWeight="medium">{titleOf(file)}</Span>
                    <Span className="is-quiet" textSize="7">
                      {isPhone
                        ? `${file.detail}. ${who}, ${when}`
                        : file.detail}
                    </Span>
                  </span>
                  {!isPhone && (
                    <>
                      <span className="file-who">
                        <Face id={file.who} size={24} />
                        {who}
                      </span>
                      <Span className="is-quiet file-where" textSize="7">
                        {capital(nameOf(file.channel))}
                      </Span>
                      <Span className="is-quiet file-when" textSize="7">
                        {capital(when)}
                      </Span>
                    </>
                  )}
                  <Icon name="arrow-right" size="small" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={<Icon name="folder-open" size="large" />}
          title="No file by that name here"
          titleAs="h3"
          description="Try fewer letters, or choose Everything."
        />
      )}
      {pages > 1 && (
        <Pagination
          align="centered"
          size="small"
          aria-label="Pages of files"
          mt="4"
          total={pages}
          current={at}
          onPageChange={next => ask({ page: String(next) })}
        />
      )}
      {!isWide && (
        <Sidebar
          position="left"
          width="18rem"
          isOpen={isChoosing}
          onClose={() => setIsChoosing(false)}
          aria-label="Where files were shared"
        >
          <div className="files-tree">
            {tree}
            <Button
              color="primary"
              isFullwidth
              mt="4"
              onClick={() => setIsChoosing(false)}
            >
              Show {found.length} {found.length === 1 ? 'file' : 'files'}
            </Button>
          </div>
        </Sidebar>
      )}
    </TeamPage>
  );
}
