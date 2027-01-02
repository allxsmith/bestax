import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  EmptyState,
  Icon,
  Input,
  Notification,
  PasswordInput,
  SegmentedControl,
  Select,
  Span,
  Taginput,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Board, cutWords, Hung } from '../composites/Board';
import { Key } from '../composites/Key';
import { CardArt } from '../scenes/card-art';
import { useBoard } from '../composites/trouble';
import { useNewKey } from '../composites/useNewKey';
import { useTitle } from '../composites/useTitle';
import { useVault } from '../composites/useVault';
import { capitalized, inWords, listed, plural } from '../composites/words';
import type { ItemDraft, ItemSummary } from '../vault';
import { makePassword, RECIPES } from '../vault/maker';
import { howHard } from '../vault/strength';

const FOLDERS = ['Home', 'Money', 'Work', 'Shopping', 'Time off'];

type FormKind = 'login' | 'card' | 'note';

const KINDS: { value: FormKind | 'passkey'; label: string }[] = [
  { value: 'login', label: 'Login' },
  { value: 'card', label: 'Card' },
  { value: 'note', label: 'Note' },
  { value: 'passkey', label: 'Passkey' },
];

/** Every field of every kind, and what each has to be. */
const fields = z.object({
  kind: z.enum(['login', 'card', 'note']),
  name: z.string().trim().min(1, 'Give it a name'),
  folder: z.string(),
  tags: z.array(z.string()),
  isFavorite: z.boolean(),
  isHousehold: z.boolean(),
  site: z.string().trim(),
  user: z.string().trim(),
  password: z.string(),
  note: z.string().trim(),
  bank: z.string().trim(),
  holder: z.string().trim(),
  number: z.string().trim(),
  expires: z.string().trim(),
  code: z.string().trim(),
  about: z.string().trim(),
  text: z.string().trim(),
});
type Fields = z.output<typeof fields>;

const EXPIRES = /^(0[1-9]|1[0-2])\s*\/\s*(\d\d)$/;

/** The rest of the rules, which go by the kind and by whether it's new. */
const schemaFor = (isNew: boolean) =>
  fields.superRefine((item, context) => {
    const wrong = (path: keyof Fields, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message });
    if (item.kind === 'login' && isNew && !item.password)
      wrong('password', 'Type an invented one, or make one');
    if (item.kind === 'card') {
      if (!item.bank) wrong('bank', 'Say whose card it is');
      if (
        (isNew || item.number) &&
        !/^\d{12,19}$/.test(item.number.replace(/[\s-]/g, ''))
      )
        wrong('number', 'Use 12 to 19 digits, invented ones');
      if (!EXPIRES.test(item.expires)) wrong('expires', 'Write it like 08/29');
      if (item.code && !/^\d{3,4}$/.test(item.code))
        wrong('code', 'Use 3 or 4 digits');
    }
    if (item.kind === 'note' && !item.text)
      wrong('text', 'Write something to keep');
  });

const EMPTY: Fields = {
  kind: 'login',
  name: '',
  folder: FOLDERS[0],
  tags: [],
  isFavorite: false,
  isHousehold: false,
  site: '',
  user: '',
  password: '',
  note: '',
  bank: '',
  holder: 'Casey Miller',
  number: '',
  expires: '',
  code: '',
  about: '',
  text: '',
};

const monthOf = (expires: string) => {
  const [, month, year] = EXPIRES.exec(expires) ?? [];
  return `20${year}-${month}`;
};

/** An item as the form holds it, its secrets left blank. */
function fieldsOf(item: ItemSummary, text: string): Fields {
  const { name, folder, tags, isFavorite, isHousehold } = item;
  const shared = { ...EMPTY, name, folder, tags, isFavorite, isHousehold };
  if (item.kind === 'card') {
    const [year, month] = item.expires.split('-');
    return {
      ...shared,
      kind: 'card',
      bank: item.bank,
      holder: item.holder,
      expires: `${month}/${year.slice(2)}`,
    };
  }
  if (item.kind === 'note')
    return { ...shared, kind: 'note', about: item.about, text };
  if (item.kind === 'passkey') return shared;
  return {
    ...shared,
    kind: 'login',
    site: item.site,
    user: item.user,
    note: item.note,
  };
}

/** What the store keeps. A secret left blank stays as it was. */
function draftOf(item: Fields, id: string | undefined): ItemDraft {
  const { name, folder, tags, isFavorite, isHousehold } = item;
  const shared = { id, name, folder, tags, isFavorite, isHousehold };
  if (item.kind === 'card')
    return {
      ...shared,
      kind: 'card',
      bank: item.bank,
      holder: item.holder,
      expires: monthOf(item.expires),
      number: item.number || undefined,
      code: item.code || undefined,
    };
  if (item.kind === 'note')
    return { ...shared, kind: 'note', about: item.about, text: item.text };
  return {
    ...shared,
    kind: 'login',
    site: item.site,
    user: item.user,
    note: item.note,
    password: item.password || undefined,
  };
}

/** What the password being typed would hang on. */
function KeyPreview({
  name,
  password,
  id,
}: {
  name: string;
  password: string;
  id?: string;
}) {
  const { items } = useVault();
  const { hangingOf } = useBoard();
  const key = useNewKey(password);
  const now = id ? hangingOf(id) : undefined;
  const others = key
    ? items.filter(item => key.items.includes(item.id) && item.id !== id)
    : [];
  const me = { id: 'this-one', name: name.trim() || 'This one' };
  return (
    <Board className="preview">
      <h2 className="rail-title">
        {key
          ? others.length > 0
            ? 'This goes on a key you have'
            : 'This gets a key of its own'
          : now
            ? 'The key it hangs on'
            : 'No key yet'}
      </h2>
      {key ? (
        <div className="peg">
          <Hung
            shape={key}
            tags={[...others, me]}
            why={`${cutWords(key.cuts)}. ${howHard(key.cuts)}.`}
          />
        </div>
      ) : now ? (
        <div className="peg">
          <Hung shape={now.key} metal={now.metal} tags={now.logins} />
        </div>
      ) : (
        <>
          <div className="bare-peg" aria-hidden="true">
            <span className="peg-pin" />
          </div>
          <p className="is-quiet">
            Type an invented password, or make one, and its key is cut here.
          </p>
        </>
      )}
    </Board>
  );
}

function ItemForm({ item, text }: { item?: ItemSummary; text: string }) {
  const { act, store, items, handed, handOver } = useVault();
  const navigate = useNavigate();
  const [isPasskey, setPasskey] = useState(false);
  const [isVisible, setVisible] = useState(false);
  const [isDeleting, setDeleting] = useState(false);
  const form = useForm({
    schema: schemaFor(!item),
    defaultValues: item ? fieldsOf(item, text) : { ...EMPTY, password: handed },
  });
  // One handed over is for this visit only.
  useEffect(() => () => handOver(''), [handOver]);
  const [kind, name, password, bank, holder, number] = useWatch({
    control: form.control,
    name: ['kind', 'name', 'password', 'bank', 'holder', 'number'],
  });
  const same = useNewKey(kind === 'login' ? password : '');
  const sharers = same
    ? items.filter(each => same.items.includes(each.id) && each.id !== item?.id)
    : [];
  const back = item ? `/items/${item.id}` : '/';

  async function keep(values: Fields) {
    let id = item?.id ?? '';
    const isSaved = await act(async () => {
      ({ id } = await store.save(draftOf(values, item?.id)));
    }, `${values.name} is kept.`);
    if (isSaved) void navigate(`/items/${id}`, { replace: true });
  }

  return (
    <>
      <Link to={back} className="back-link">
        <Icon name="chevron-left" size="small" />
        {item ? item.name : 'Vault'}
      </Link>
      <div className="two-columns is-narrow-last is-form">
        <Box className="form-box">
          <Title as="h1" textSize="3" mb="5">
            {item
              ? `Edit ${item.name}`
              : `Add a ${isPasskey ? 'passkey' : kind}`}
          </Title>
          {!item && (
            <SegmentedControl
              aria-label="What to add"
              value={isPasskey ? 'passkey' : kind}
              onChange={value => {
                setPasskey(value === 'passkey');
                if (value !== 'passkey') {
                  form.setValue('kind', value as FormKind);
                  form.clearErrors();
                }
              }}
              color="primary"
              className="kinds"
            >
              {KINDS.map(({ value, label }) => (
                <SegmentedControl.Segment key={value} value={value}>
                  {label}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          )}
          {isPasskey ? (
            <>
              <p className="lead">
                A passkey is made on the site it’s for, not here. Look for “Add
                a passkey” in its security settings, and it shows up in your
                vault.
              </p>
              <Button as={Link} to="/">
                Back to the vault
              </Button>
            </>
          ) : (
            <Form form={form} onSubmit={keep} autoComplete="off">
              <div className="fields">
                <Input
                  bind={form.field('name')}
                  label="Name"
                  placeholder={kind === 'login' ? 'Gableway' : undefined}
                  autoComplete="off"
                />
                {kind === 'login' && (
                  <>
                    <Input
                      bind={form.field('site')}
                      label="Website"
                      placeholder="gableway.example"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                    />
                    <div className="is-whole">
                      <Input
                        bind={form.field('user')}
                        label="Username or email"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                      />
                    </div>
                    <div className="is-whole">
                      <PasswordInput
                        bind={form.field('password')}
                        label={item ? 'A new password' : 'Password'}
                        message={
                          item
                            ? 'Leave it empty to keep the one it has.'
                            : 'An invented one. Never one you use.'
                        }
                        visible={isVisible}
                        onVisibleChange={setVisible}
                        autoComplete="off"
                        className="is-password"
                      />
                      <div role="status">
                        {sharers.length > 0 && (
                          <Notification className="reused">
                            <Icon name="triangle-exclamation" size="small" />
                            <span>
                              <strong>
                                {capitalized(inWords(sharers.length))}{' '}
                                {plural(
                                  sharers.length,
                                  'login uses',
                                  'logins use'
                                )}{' '}
                                this one already:
                              </strong>{' '}
                              {listed(sharers.map(each => each.name))}.
                            </span>
                          </Notification>
                        )}
                      </div>
                      <Button
                        type="button"
                        onClick={() => {
                          form.setValue(
                            'password',
                            makePassword(RECIPES.words),
                            { shouldDirty: true, shouldValidate: true }
                          );
                          setVisible(true);
                        }}
                      >
                        <Icon name="arrows-rotate" size="small" />
                        <Span>Make a new one</Span>
                      </Button>
                    </div>
                  </>
                )}
                {kind === 'card' && (
                  <>
                    <Input
                      bind={form.field('bank')}
                      label="Whose card it is"
                      placeholder="Thistlebrook"
                      autoComplete="off"
                    />
                    <div className="is-whole">
                      <Input
                        bind={form.field('number')}
                        label={item ? 'A new card number' : 'Card number'}
                        message={
                          item
                            ? 'Leave it empty to keep the one it has.'
                            : 'Any digits you like. Never a real card.'
                        }
                        inputMode="numeric"
                        autoComplete="off"
                      />
                    </div>
                    <Input
                      bind={form.field('expires')}
                      label="Good until"
                      placeholder="08/29"
                      autoComplete="off"
                    />
                    <Input
                      bind={form.field('code')}
                      label={item ? 'A new security code' : 'Security code'}
                      inputMode="numeric"
                      autoComplete="off"
                    />
                    <div className="is-whole">
                      <Input
                        bind={form.field('holder')}
                        label="Name on it"
                        autoComplete="off"
                      />
                    </div>
                  </>
                )}
                {kind === 'note' && (
                  <>
                    <Input
                      bind={form.field('about')}
                      label="What it’s about"
                      message="Shows in the list, so keep secrets out of it."
                      autoComplete="off"
                    />
                    <div className="is-whole">
                      <TextArea
                        bind={form.field('text')}
                        label="The note"
                        rows={6}
                      />
                    </div>
                  </>
                )}
                <Select bind={form.field('folder')} label="Folder" isFullwidth>
                  {FOLDERS.map(folder => (
                    <option key={folder}>{folder}</option>
                  ))}
                </Select>
                <Taginput
                  bind={form.field('tags')}
                  label="Tags"
                  placeholder="Add a tag"
                />
                {kind === 'login' && (
                  <div className="is-whole">
                    <TextArea
                      bind={form.field('note')}
                      label="Note"
                      rows={3}
                      placeholder="Anything you’d want to know next time"
                      message="Shows as it is, so keep secrets out of it."
                    />
                  </div>
                )}
                <div className="is-whole ticks">
                  <Checkbox bind={form.field('isFavorite')} color="primary">
                    {' '}
                    Keep it with my favorites
                  </Checkbox>
                  <Checkbox bind={form.field('isHousehold')} color="primary">
                    {' '}
                    Share it with the household
                  </Checkbox>
                </div>
              </div>
              <div className="form-actions">
                <FormSubmit color="primary">Save</FormSubmit>
                <Button as={Link} to={back}>
                  Cancel
                </Button>
                {item && (
                  <Button
                    type="button"
                    className="delete-button"
                    onClick={() => setDeleting(true)}
                  >
                    <Icon name="trash" size="small" />
                    <Span>Delete</Span>
                  </Button>
                )}
              </div>
            </Form>
          )}
        </Box>
        {isPasskey ? (
          <Board className="preview">
            <h2 className="rail-title">A passkey is steel</h2>
            <div className="peg">
              <Key
                shape={{ cut: 'humbrook-passkey', cuts: 9 }}
                metal="steel"
                length="9.375rem"
              />
              <p className="peg-why">Nothing to guess, or to type</p>
            </div>
          </Board>
        ) : (
          <>
            {kind === 'login' && (
              <KeyPreview name={name} password={password} id={item?.id} />
            )}
            {kind === 'card' && (
              <Board className="preview">
                <h2 className="rail-title">The card, as the vault draws it</h2>
                <CardArt
                  issuer={bank}
                  product={name}
                  holder={holder}
                  lastFour={
                    number.replace(/\D/g, '').slice(-4) ||
                    (item?.kind === 'card' ? item.ending : '')
                  }
                  label=""
                />
              </Board>
            )}
            {kind === 'note' && (
              <Board className="preview">
                <h2 className="rail-title">A note hangs on no key</h2>
                <p className="is-quiet">
                  Its words stay hidden until you ask for them. The list shows
                  its name and what it’s about.
                </p>
              </Board>
            )}
          </>
        )}
      </div>
      {item && (
        <Dialog
          isOpen={isDeleting}
          portal
          title={`Delete ${item.name}?`}
          message="It goes for good, for you and for anyone you shared it with."
          confirmText="Delete it"
          cancelText="Keep it"
          type="danger"
          focusCancel
          onCancel={() => setDeleting(false)}
          onConfirm={async () => {
            setDeleting(false);
            // Away from its page first, which would say that it's gone.
            await navigate('/', { replace: true });
            void act(() => store.remove(item.id), `${item.name} is deleted.`);
          }}
        />
      )}
    </>
  );
}

/** A note's words go in the form, so they're opened before it shows. */
function EditNote({ item }: { item: ItemSummary }) {
  const { reveal } = useVault();
  const navigate = useNavigate();
  const [text, setText] = useState<string>();
  useEffect(() => {
    let isCurrent = true;
    void reveal(item.id, 'text').then(found => {
      if (!isCurrent) return;
      if (found === null) void navigate(`/items/${item.id}`, { replace: true });
      else setText(found);
    });
    return () => {
      isCurrent = false;
    };
    // Once for the page: a reload of the vault mustn't undo what's typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);
  return text === undefined ? null : <ItemForm item={item} text={text} />;
}

export function EditItem() {
  const { items } = useVault();
  const { id } = useParams();
  const item = id ? items.find(each => each.id === id) : undefined;
  useTitle(id ? (item ? `Edit ${item.name}` : 'Not in the vault') : 'Add');
  if (id && (!item || item.kind === 'passkey'))
    return (
      <EmptyState
        icon={<Icon name="key" />}
        title={item ? 'Nothing to edit' : 'That isn’t in the vault'}
        titleAs="h1"
        description={
          item
            ? 'A passkey can only be changed on the site it’s for.'
            : 'It may have been deleted, or the address is wrong.'
        }
      >
        <Button as={Link} to="/">
          Back to the vault
        </Button>
      </EmptyState>
    );
  return item?.kind === 'note' ? (
    <EditNote key={item.id} item={item} />
  ) : (
    <ItemForm key={id ?? 'new'} item={item} text="" />
  );
}
