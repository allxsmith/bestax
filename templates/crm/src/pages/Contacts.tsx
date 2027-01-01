import { useMemo, useState } from 'react';
import { Link, useNavigation, useHref } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Select,
  Span,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { DataTablePanel } from '../blocks/data-table-panel';
import { saveFile } from '../blocks/file-save';
import { crmApi } from '../api';
import { TEAM, type Contact, type PersonId } from '../data/seed';
import { dueInLine, lastSpoke } from '../dates';
import { AddContact } from '../composites/AddForms';
import { PageHeader } from '../composites/PageHeader';
import { Email, KIND, Owner, RelationshipTag } from '../composites/Tags';
import { tableInAddress, useAddress } from '../composites/useAddress';
import { quietFor, useCrm } from '../composites/useCrm';
import { useNarrow } from '../composites/useNarrow';
import { useSend } from '../composites/useSend';

/** The views the tabs link to, by their address. */
const VIEWS: { key: string; label: string; has: (c: Contact) => boolean }[] = [
  { key: 'all', label: 'All', has: () => true },
  { key: 'mine', label: 'Mine', has: c => c.owner === 'me' },
  { key: 'clients', label: 'Clients', has: c => c.relationship === 'Client' },
  {
    key: 'prospects',
    label: 'Prospects',
    has: c => c.relationship === 'Prospect',
  },
  { key: 'quiet', label: 'Going quiet', has: c => quietFor(c) > 0 },
];

function LastSpoke({ contact: c }: { contact: Contact }) {
  const quiet = quietFor(c) > 0;
  return (
    <Span
      textColor={quiet ? 'warning' : undefined}
      colorShade={quiet ? 'bold' : undefined}
    >
      {c.last && (
        <Icon
          name={KIND[c.via].icon}
          size="small"
          ariaLabel={KIND[c.via].label}
        />
      )}{' '}
      {lastSpoke(c)}
    </Span>
  );
}

const PAGE_SIZES = [10, 25, 50];

function useColumns(): DataTableColumn<Contact>[] {
  const { companyName, person, tasks } = useCrm();
  const narrow = useNarrow();
  return useMemo(() => {
    const nextStep = (c: Contact) => {
      const next = tasks.find(t => t.contact === c.id && !t.done);
      return next
        ? `${KIND[next.kind].label}, ${dueInLine(next.due)}`
        : 'None set';
    };
    const all: (DataTableColumn<Contact> & { wide?: boolean })[] = [
      {
        id: 'name',
        header: 'Name',
        sortable: true,
        isRowHeader: true,
        // What the search reads. A phone has only this column, so it reads
        // what the others would say too.
        format: (name, c) =>
          [
            name,
            c.email,
            ...(narrow
              ? [
                  c.role,
                  companyName(c.company),
                  c.relationship,
                  person(c.owner),
                  lastSpoke(c),
                  nextStep(c),
                ]
              : []),
          ]
            .map(String)
            .join(', '),
        cell: c => (
          <Flex alignItems="center" gap="2">
            <Avatar
              name={c.name}
              size={32}
              color={TEAM[c.owner].color}
              aria-hidden
            />
            <Block mb="0" className="shrinks">
              <Link to={`/app/contacts/${c.id}`}>{c.name}</Link>
              <Paragraph textSize="7" textWeight="normal">
                {narrow ? (
                  `${c.role}, ${companyName(c.company)}`
                ) : (
                  <Email address={c.email} />
                )}
              </Paragraph>
              {narrow && (
                <Paragraph textSize="7" textWeight="normal">
                  <RelationshipTag is={c.relationship} />{' '}
                  <LastSpoke contact={c} />
                </Paragraph>
              )}
            </Block>
          </Flex>
        ),
      },
      {
        id: 'company',
        header: 'Company',
        sortable: true,
        wide: true,
        accessor: c => companyName(c.company),
        format: (name, c) => `${String(name)}, ${c.role}`,
        cell: c => (
          <>
            {companyName(c.company)}
            <Paragraph textSize="7">{c.role}</Paragraph>
          </>
        ),
      },
      {
        id: 'relationship',
        header: 'Relationship',
        wide: true,
        cell: c => <RelationshipTag is={c.relationship} />,
      },
      {
        id: 'owner',
        header: 'Owner',
        wide: true,
        accessor: c => person(c.owner),
        cell: c => <Owner id={c.owner} />,
      },
      {
        id: 'last',
        header: 'Last contact',
        sortable: true,
        sortDescFirst: true,
        wide: true,
        format: (_, c) => lastSpoke(c),
        cell: c => <LastSpoke contact={c} />,
      },
      {
        id: 'next',
        header: 'Next step',
        wide: true,
        accessor: nextStep,
      },
    ];
    return all.filter(column => !(narrow && column.wide));
  }, [companyName, narrow, person, tasks]);
}

/** Every fact a contact has, for the export, whatever the window's width. */
function useSheet(): DataTableColumn<Contact>[] {
  const { companyName, person } = useCrm();
  return useMemo(
    () => [
      { id: 'name', header: 'Name' },
      { id: 'email', header: 'Email' },
      { id: 'phone', header: 'Phone' },
      { id: 'role', header: 'Role' },
      {
        id: 'company',
        header: 'Company',
        accessor: c => companyName(c.company),
      },
      { id: 'relationship', header: 'Relationship' },
      { id: 'owner', header: 'Owner', accessor: c => person(c.owner) },
      { id: 'last', header: 'Last contact' },
    ],
    [companyName, person]
  );
}

export function Contacts() {
  const { contacts, companies, companyName, person } = useCrm();
  const navigation = useNavigation();
  const [send, problem] = useSend();
  const [adding, setAdding] = useState(false);
  const [held, change, addressWith] = useAddress(
    'view',
    'q',
    'company',
    'owner',
    'sort',
    'page',
    'rows'
  );
  const { company } = held;
  const owner = Object.hasOwn(TEAM, held.owner) ? held.owner : '';
  const pageSize = PAGE_SIZES.find(size => String(size) === held.rows) ?? 10;
  const view = VIEWS.find(v => v.key === held.view) ?? VIEWS[0];
  const rows = useMemo(
    () =>
      contacts.filter(
        c =>
          view.has(c) &&
          (!owner || c.owner === owner) &&
          (!company || c.company === company)
      ),
    [contacts, view, owner, company]
  );
  const columns = useColumns();
  const table = useDataTable({
    ...tableInAddress(held, change, columns),
    columns,
    data: rows,
    selectionMode: 'multiple',
    pageSize,
  });
  // The export holds the rows the table lets through, in its order.
  const sheet = useDataTable({ columns: useSheet(), data: table.getRows() });
  // A selection is of the rows on show, so a filter starts it again.
  const shown = `${view.key}|${owner}|${company}`;
  const [selectionFor, setSelectionFor] = useState(shown);
  if (selectionFor !== shown) {
    setSelectionFor(shown);
    if (table.state.selected.length) table.setSelected([]);
  }
  const filtered = Boolean(table.state.search || owner || company);
  const clear = () => {
    change({ q: '', company: '', owner: '', page: '' });
    // The button goes with the filters, so focus moves to the search box.
    document
      .querySelector<HTMLInputElement>('#contacts input[type="search"]')
      ?.focus();
  };
  // Where a navigation goes is the whole address, its folder included.
  const contactsHref = useHref('/app/contacts');
  const loading =
    navigation.state === 'loading' &&
    navigation.location.pathname === contactsHref &&
    contacts.length === 0;
  return (
    <>
      <PageHeader
        title="Contacts"
        description="Everyone Cairnway works with, and when you last spoke."
        actions={
          <>
            <Button
              onClick={() =>
                saveFile('cairnway-contacts.csv', sheet.toCSV(), 'text/csv')
              }
            >
              <Icon name="file-csv" />
              <Span>Export CSV</Span>
            </Button>
            <Button color="primary" onClick={() => setAdding(true)}>
              <Icon name="user-plus" />
              <Span>Add a contact</Span>
            </Button>
          </>
        }
      />
      <DataTablePanel
        id="contacts"
        table={table}
        label="Contacts"
        noun="contacts"
        searchLabel="Search contacts"
        views={VIEWS.map(v => ({
          key: v.key,
          label: v.label,
          count: contacts.filter(v.has).length,
        }))}
        view={view.key}
        renderViewLink={(v, children, active) => (
          <Link
            to={{
              search: addressWith({
                view: v.key === 'all' ? '' : v.key,
                page: '',
              }),
            }}
            preventScrollReset
            aria-current={active ? 'page' : undefined}
          >
            {children}
          </Link>
        )}
        filters={
          <>
            <Select
              aria-label="Company"
              value={company}
              onChange={event =>
                change({ company: event.target.value, page: '' })
              }
            >
              <option value="">All companies</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Owner"
              value={owner}
              onChange={event =>
                change({ owner: event.target.value, page: '' })
              }
            >
              <option value="">Any owner</option>
              {(Object.keys(TEAM) as PersonId[]).map(id => (
                <option key={id} value={id}>
                  {person(id)}
                </option>
              ))}
            </Select>
          </>
        }
        tools={
          filtered && (
            <Button color="text" onClick={clear}>
              <Icon name="xmark" />
              <Span>Clear filters</Span>
            </Button>
          )
        }
        bulkActions={selected => (
          <>
            <Button
              as="a"
              size="small"
              href={`mailto:${contacts
                .filter(c => selected.includes(c.id))
                .map(c => c.email)
                .join(',')}`}
            >
              <Icon name="envelope" />
              <Span>Email</Span>
            </Button>
            <Select
              size="small"
              aria-label="Change owner"
              value=""
              onChange={event => {
                const to = event.target.value as PersonId;
                void send(() => crmApi.setOwner(selected, to)).then(
                  done => done && table.setSelected([])
                );
              }}
            >
              <option value="" disabled>
                Change owner
              </option>
              {(Object.keys(TEAM) as PersonId[]).map(id => (
                <option key={id} value={id}>
                  {person(id)}
                </option>
              ))}
            </Select>
          </>
        )}
        loading={loading}
        empty={
          <EmptyState
            icon={<Icon name="address-book" />}
            title={
              company ? `Nobody at ${companyName(company)}` : 'Nobody here'
            }
            titleAs="h2"
            description="Try another view, or fewer filters."
          />
        }
        noResults={
          <EmptyState
            icon={<Icon name="magnifying-glass" />}
            title="No contacts match"
            titleAs="h2"
            description="Try part of a name, or fewer filters."
          >
            <EmptyState.Actions>
              <Button onClick={clear}>
                <Icon name="xmark" />
                <Span>Clear filters</Span>
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        }
        pageSizes={PAGE_SIZES}
        onPageSizeChange={size => change({ rows: String(size), page: '' })}
      />
      <AddContact open={adding} onClose={() => setAdding(false)} />
      {problem}
    </>
  );
}
