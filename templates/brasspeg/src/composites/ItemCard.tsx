// One item, opened: what it is, its key, and a line for each thing in it.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Button,
  Icon,
  IconButton,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { CardArt } from '../scenes/card-art';
import type {
  CardSummary,
  ItemSummary,
  LoginSummary,
  NoteSummary,
  PasskeySummary,
  PastSecret,
  SecretField,
} from '../vault';
import { howHard } from '../vault/strength';
import { Board, cutWords } from './Board';
import { dayWords, monthWords } from './dates';
import { Key } from './Key';
import { Line } from './Panel';
import { Secret } from './Secret';
import { ShareDialog } from './ShareDialog';
import { Tile } from './Tile';
import { troubleWords, useBoard } from './trouble';
import { useVault } from './useVault';
import { capitalized, firstName, listed } from './words';

/** A secret that's shown on a press and hidden on the next. */
function useSecret(id: string, field: SecretField, version?: string) {
  const { reveal } = useVault();
  const [value, setValue] = useState<string | null>(null);
  return {
    value,
    toggle: async () =>
      setValue(value === null ? await reveal(id, field, version) : null),
  };
}

const DOTS = '••••••••••••';

function Eye({
  name,
  isShown,
  onPress,
}: {
  name: string;
  isShown: boolean;
  onPress: () => void;
}) {
  return (
    <IconButton
      icon={isShown ? 'eye-slash' : 'eye'}
      aria-label={`${isShown ? 'Hide' : 'Show'} ${name}`}
      onClick={onPress}
    />
  );
}

function SecretLine({
  item,
  field,
  label,
  dots = DOTS,
}: {
  item: ItemSummary;
  field: SecretField;
  label: string;
  dots?: string;
}) {
  const { copySecret } = useVault();
  const { value, toggle } = useSecret(item.id, field);
  const name = label.toLowerCase();
  return (
    <Line
      label={label}
      actions={
        <>
          <Eye name={name} isShown={value !== null} onPress={toggle} />
          <IconButton
            icon="copy"
            aria-label={`Copy ${name}`}
            onClick={() => void copySecret(label, item.id, field)}
          />
        </>
      }
    >
      {value === null ? (
        <>
          <Span aria-hidden="true">{dots}</Span>
          <span className="is-sr-only">Hidden</span>
        </>
      ) : (
        <Secret value={value} />
      )}
    </Line>
  );
}

function CopyLine({ label, text }: { label: string; text: string }) {
  const { copyText } = useVault();
  return (
    <Line
      label={label}
      actions={
        <IconButton
          icon="copy"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={() => void copyText(label, text)}
        />
      }
    >
      {text}
    </Line>
  );
}

function SiteLine({ site }: { site: string }) {
  const { say } = useVault();
  if (!site) return null;
  return (
    <Line
      label="Website"
      actions={
        <IconButton
          icon="arrow-up-right-from-square"
          aria-label={`Open ${site}`}
          onClick={() =>
            say(`${site} is invented, so there’s nothing to open.`)
          }
        />
      }
    >
      {site}
    </Line>
  );
}

function WhoLine({ item }: { item: ItemSummary }) {
  const { people, shares } = useVault();
  const [isSharing, setSharing] = useState(false);
  const mine = shares.filter(share => share.itemId === item.id);
  const direct = people.filter(person =>
    mine.some(({ to }) => 'personId' in to && to.personId === person.id)
  );
  const family = item.isHousehold
    ? people.filter(person => person.access !== 'owner' && !person.isInvited)
    : [];
  const others = [...new Set([...family, ...direct])];
  const hasLink = mine.some(({ to }) => 'link' in to);
  const who = [
    'you',
    ...others.map(person => firstName(person.name)),
    ...(hasLink ? ['one guest with a link'] : []),
  ];
  const canOnlyUse = mine.length > 0 && !item.isHousehold && !hasLink;
  const users = direct.filter(person =>
    mine.some(
      ({ to, access }) =>
        'personId' in to && to.personId === person.id && access === 'use'
    )
  );
  return (
    <>
      <Line
        label="Who has it"
        actions={
          <Button onClick={() => setSharing(true)}>
            <Icon name="user-plus" size="small" />
            <Span>Share</Span>
          </Button>
        }
      >
        <div className="who">
          {others.map(person => (
            <Avatar key={person.id} name={person.name} size={32} aria-hidden />
          ))}
          <span>
            {who.length === 1 ? 'Only you' : capitalized(listed(who))}.
            {item.isHousehold && ' It’s in the household’s folder.'}
            {canOnlyUse &&
              users.length > 0 &&
              ` ${listed(users.map(person => firstName(person.name)))} can use it, not change it.`}
          </span>
        </div>
      </Line>
      <ShareDialog
        item={item}
        isOpen={isSharing}
        onClose={() => setSharing(false)}
      />
    </>
  );
}

function PastKey({ item, past }: { item: LoginSummary; past: PastSecret }) {
  const { value, toggle } = useSecret(item.id, 'password', past.version);
  const from = dayWords(past.from);
  return (
    <li className="past">
      <Key shape={past.key} metal="tarnish" length="4.625rem" isFlat />
      <div className="past-words">
        <span>{from}</span> <span>to {dayWords(past.to)}</span>
        {value !== null && (
          <div>
            <Secret value={value} />
          </div>
        )}
      </div>
      <Eye
        name={`the password from ${from}`}
        isShown={value !== null}
        onPress={toggle}
      />
    </li>
  );
}

function History({
  item,
  titleAs: TitleTag,
}: {
  item: LoginSummary;
  titleAs: 'h2' | 'h3';
}) {
  const { store } = useVault();
  const [past, setPast] = useState<PastSecret[]>([]);
  const cut = item.key.cut;
  useEffect(() => {
    let isCurrent = true;
    store.history(item.id).then(
      found => isCurrent && setPast(found),
      () => undefined
    );
    return () => {
      isCurrent = false;
    };
  }, [store, item.id, cut]);
  if (past.length === 0) return null;
  return (
    <section className="line">
      <TitleTag className="line-label">Keys before this one</TitleTag>
      <ol>
        {past.map(each => (
          <PastKey key={each.version} item={item} past={each} />
        ))}
      </ol>
    </section>
  );
}

function LoginHead({ item }: { item: LoginSummary }) {
  const { hangingOf } = useBoard();
  const hanging = hangingOf(item.id);
  const { trouble } = hanging ?? {};
  return (
    <div className="item-key">
      <Key shape={item.key} metal={hanging?.metal} length="13.5rem" isFlat />
      <p>
        <strong>{cutWords(item.key.cuts)}</strong>
        <span>
          {trouble?.kind === 'reused'
            ? troubleWords(trouble)
            : `${howHard(item.key.cuts)}, ${trouble?.kind === 'old' ? `set in ${trouble.year}` : 'used once'}`}
        </span>
        {trouble && <Link to={`/checkup/${item.id}`}>Change it</Link>}
      </p>
    </div>
  );
}

function LoginLines({ item }: { item: LoginSummary }) {
  return (
    <>
      {item.user && <CopyLine label="Username" text={item.user} />}
      <SecretLine
        key={item.key.cut}
        item={item}
        field="password"
        label="Password"
      />
      <SiteLine site={item.site} />
      {item.note && <Line label="Note">{item.note}</Line>}
    </>
  );
}

function CardLines({ item }: { item: CardSummary }) {
  return (
    <>
      <SecretLine
        item={item}
        field="number"
        label="Card number"
        dots={`•••• ${item.ending}`}
      />
      <Line label="Good until">{monthWords(item.expires)}</Line>
      {item.hasCode && (
        <SecretLine item={item} field="code" label="Security code" dots="•••" />
      )}
    </>
  );
}

function NoteLines({ item }: { item: NoteSummary }) {
  const { copySecret } = useVault();
  const { value, toggle } = useSecret(item.id, 'text');
  return (
    <>
      <Line
        label="Note"
        actions={
          <>
            <Eye name="the note" isShown={value !== null} onPress={toggle} />
            <IconButton
              icon="copy"
              aria-label="Copy the note"
              onClick={() => void copySecret('Note', item.id, 'text')}
            />
          </>
        }
      >
        {value === null ? (
          <span className="is-quiet">Hidden until you ask for it</span>
        ) : (
          <span className="note-text">{value}</span>
        )}
      </Line>
      <Line label="Changed">{dayWords(item.changed)}</Line>
    </>
  );
}

function PasskeyLines({ item }: { item: PasskeySummary }) {
  return (
    <>
      <Line label="Opens">
        {item.site}, as {item.user}
      </Line>
      <Line label="Made on">
        {item.madeOn}, {dayWords(item.changed)}
      </Line>
      <Line label="Nothing to copy">
        A passkey can’t be read out, guessed or used twice. It unlocks with your
        finger or this device’s PIN.
      </Line>
    </>
  );
}

const KIND_WORDS = { card: 'Card', note: 'Note', passkey: 'Passkey' } as const;

/** A passkey has nothing to guess, so its key has every cut there is. */
const MOST_CUTS = 9;

export function ItemCard({
  item,
  titleAs,
}: {
  item: ItemSummary;
  titleAs: 'h1' | 'h2';
}) {
  const under =
    item.kind === 'login'
      ? [item.folder, ...item.tags]
      : [KIND_WORDS[item.kind], item.folder, ...item.tags];
  return (
    <article className="item-card" aria-labelledby="item-name">
      <Board className="item-head">
        <div className="item-title">
          <Tile item={item} size={48} />
          <div>
            <Title as={titleAs} id="item-name" mb="0">
              {item.name}
            </Title>
            <p className="is-quiet">{under.join(', ')}</p>
          </div>
          {item.kind !== 'passkey' && (
            <Button
              as={Link}
              to={`/items/${item.id}/edit`}
              isOutlined
              className="item-edit"
            >
              <Icon name="pen" size="small" />
              <Span>Edit</Span>
            </Button>
          )}
        </div>
        {item.kind === 'login' && <LoginHead item={item} />}
        {item.kind === 'card' && (
          <div className="item-art">
            <CardArt
              issuer={item.bank}
              product={item.name}
              holder={item.holder}
              lastFour={item.ending}
              label=""
            />
          </div>
        )}
        {item.kind === 'passkey' && (
          <div className="item-key">
            <Key
              shape={{ cut: item.id, cuts: MOST_CUTS }}
              metal="steel"
              length="13.5rem"
              isFlat
            />
            <p>
              <strong>A passkey</strong>
              <span>Nothing to guess</span>
            </p>
          </div>
        )}
      </Board>
      <dl>
        {item.kind === 'login' && <LoginLines item={item} />}
        {item.kind === 'card' && <CardLines item={item} />}
        {item.kind === 'note' && <NoteLines item={item} />}
        {item.kind === 'passkey' && <PasskeyLines item={item} />}
        {item.kind !== 'passkey' && <WhoLine item={item} />}
      </dl>
      {item.kind === 'login' && (
        <History item={item} titleAs={titleAs === 'h1' ? 'h2' : 'h3'} />
      )}
    </article>
  );
}
