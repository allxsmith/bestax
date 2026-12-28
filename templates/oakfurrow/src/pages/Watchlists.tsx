import { useState } from 'react';
import { Link as RouterLink, useLoaderData } from 'react-router';
import {
  Autocomplete,
  Block,
  Button,
  Buttons,
  Flex,
  Icon,
  Link,
  Paragraph,
  Span,
  Tabs,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import { Callout, PageHeader, useChange } from '../blocks/fintech-kit';
import { brokerApi, type Watchlist } from '../api';
import { ListDialog } from '../composites/ListDialog';
import { StocksTable } from '../composites/StocksTable';
import { planOf, writeRoom } from '../data/plans';
import { LISTED, stockOf } from '../data/stocks';

export async function watchlistsLoader() {
  return brokerApi.account();
}

/** The customer's lists, as many as their plan keeps. */
export function Watchlists() {
  const { lists, plan: planId } = useLoaderData<typeof watchlistsLoader>();
  const plan = planOf(planId)!;
  const [shownId, setShownId] = useState(lists[0].id);
  const [naming, setNaming] = useState(false);
  const at = Math.max(
    0,
    lists.findIndex(({ id }) => id === shownId)
  );
  const isFull = lists.length >= plan.lists;
  return (
    <>
      <PageHeader
        title="Watchlists"
        description="Stocks and funds you keep an eye on, in lists of your own."
        actions={
          <Button
            color="primary"
            disabled={isFull}
            onClick={() => setNaming(true)}
          >
            <Icon name="plus" />
            <Span>New list</Span>
          </Button>
        }
      />
      <Tabs
        value={at}
        onChange={next => setShownId(lists[next].id)}
        aria-label="Your lists"
      >
        <Tabs.List>
          {lists.map(({ id, name, symbols }, index) => (
            <Tabs.Tab key={id} index={index}>
              <Span mr="2">{name}</Span>
              <Tag isRounded>{symbols.length}</Tag>
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Content style={{ paddingInline: 0 }}>
          {lists.map((list, index) => (
            <Tabs.Content.Item key={list.id} index={index}>
              {index === at && <List list={list} isOnly={lists.length === 1} />}
            </Tabs.Content.Item>
          ))}
        </Tabs.Content>
      </Tabs>
      <Paragraph mt="4" textSize="7">
        {plan.name} keeps {writeRoom(plan.lists, 'watchlist')}, and you have{' '}
        {lists.length}.{' '}
        <Link as={RouterLink} to="/app/plan" textTransform="underlined">
          Change your plan
        </Link>
      </Paragraph>
      {naming && (
        <ListDialog
          title="New watchlist"
          submit="Make the list"
          onSave={async name =>
            setShownId((await brokerApi.addList(name)).list.id)
          }
          onClose={() => setNaming(false)}
        />
      )}
    </>
  );
}

function List({ list, isOnly }: { list: Watchlist; isOnly: boolean }) {
  const { busy, error, run } = useChange();
  const [open, setOpen] = useState<'rename' | 'delete'>();
  const [typed, setTyped] = useState('');
  const others = LISTED.filter(({ symbol }) => !list.symbols.includes(symbol));
  return (
    <>
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="3"
        mb="4"
      >
        <Block mb="0" flexGrow="1" style={{ maxWidth: '22rem' }}>
          <Autocomplete
            label="Add a stock or fund"
            openOnFocus
            // Not before anything is typed: tabbing past would add the first.
            keepFirst={typed !== ''}
            value={typed}
            onInput={setTyped}
            data={others.map(({ symbol, name }) => ({
              value: symbol,
              label: `${name} (${symbol})`,
            }))}
            empty="Nothing by that name is left to add."
            onSelect={item => {
              const symbol = typeof item === 'string' ? item : item?.value;
              if (!symbol) return;
              setTyped('');
              void run(() => brokerApi.watch(list.id, symbol, true));
            }}
          />
        </Block>
        <Buttons mb="0">
          <Button size="small" onClick={() => setOpen('rename')}>
            <Icon name="pen" />
            <Span>Rename</Span>
          </Button>
          <Button
            size="small"
            disabled={isOnly}
            onClick={() => setOpen('delete')}
          >
            <Icon name="trash-can" />
            <Span>Delete list</Span>
          </Button>
        </Buttons>
      </Flex>
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      <StocksTable
        label={list.name}
        stocks={list.symbols.flatMap(symbol => stockOf(symbol) ?? [])}
        empty="Nothing in this list yet. Add a stock or fund above."
        onRemove={({ symbol }) =>
          void run(() => brokerApi.watch(list.id, symbol, false))
        }
      />
      {open === 'rename' && (
        <ListDialog
          title="Rename the list"
          name={list.name}
          submit="Save the name"
          onSave={name => brokerApi.renameList(list.id, name)}
          onClose={() => setOpen(undefined)}
        />
      )}
      {open === 'delete' && (
        <AccountDialog
          icon="trash-can"
          tone="danger"
          title={`Delete ${list.name}?`}
          intro="Your shares stay as they are. Only the list goes."
          onClose={busy ? undefined : () => setOpen(undefined)}
          footer={
            <DialogActions
              onCancel={busy ? undefined : () => setOpen(undefined)}
            >
              <Button
                color="danger"
                isLoading={busy}
                onClick={() =>
                  void run(() => brokerApi.deleteList(list.id)).then(done => {
                    if (!done) setOpen(undefined);
                  })
                }
              >
                Delete the list
              </Button>
            </DialogActions>
          }
        />
      )}
    </>
  );
}
