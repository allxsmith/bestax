import { useState } from 'react';
import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  useRevalidator,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Column,
  Columns,
  CopyButton,
  DescriptionList,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Progress,
  Span,
  Strong,
  Table,
  Tabs,
  TextArea,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import { ApiError } from '../blocks/auth-kit';
import { adminApi, ago, day, money } from '../api';
import { PlanPicker } from '../composites/CustomerForms';
import { InvoiceTag, PlanTag, StatusTag } from '../composites/Tags';
import { useNarrow } from '../composites/useNarrow';
import { saveInvoice } from '../invoice';

export async function customerLoader({ params }: LoaderFunctionArgs) {
  try {
    return await adminApi.customer(String(params.id));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new Response('No workspace has that address.', { status: 404 });
    }
    throw error;
  }
}

export async function customerAction({ params, request }: ActionFunctionArgs) {
  const form = await request.formData();
  await adminApi.saveNote(String(params.id), String(form.get('note') ?? ''));
  return { saved: true };
}

type Data = Awaited<ReturnType<typeof customerLoader>>;

function Header({
  data,
  onChangePlan,
}: {
  data: Data;
  onChangePlan: () => void;
}) {
  const { customer: c } = data;
  return (
    <Box p="5" mb="4">
      <Flex alignItems="center" flexWrap="wrap" gap="4">
        <Avatar
          name={c.name}
          size="64x64"
          shape="rounded"
          color="primary"
          aria-hidden
        />
        <Block mb="0" flexGrow="1">
          <Flex alignItems="center" flexWrap="wrap" gap="2" mb="1">
            <Title as="h1" textSize="4" mb="0" mr="1">
              {c.name}
            </Title>
            <PlanTag plan={c.plan} />
            <StatusTag status={c.status} />
          </Flex>
          <Flex flexWrap="wrap" columnGap="4" rowGap="1">
            <Paragraph textSize="7" textColor="grey">
              <Icon name="globe" size="small" /> {c.domain}
            </Paragraph>
            <Paragraph textSize="7" textColor="grey">
              <Icon name="location-dot" size="small" /> {c.country}
            </Paragraph>
            <Paragraph textSize="7" textColor="grey">
              <Icon name="calendar" size="small" /> Customer since{' '}
              {day(c.signedUp)}
            </Paragraph>
          </Flex>
        </Block>
        <Buttons mb="0">
          <Button as="a" href={`mailto:${c.email}`} mb="0">
            <Icon name="envelope" />
            <Span>Email owner</Span>
          </Button>
          <Button onClick={onChangePlan} mb="0">
            <Icon name="arrows-rotate" />
            <Span>Change plan</Span>
          </Button>
        </Buttons>
      </Flex>
    </Box>
  );
}

function Tiles({ data }: { data: Data }) {
  const narrow = useNarrow();
  const { customer: c, invoices } = data;
  const paid = invoices.filter(i => i.status === 'Paid');
  return (
    <Columns isMultiline isMobile mb="4">
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Recurring revenue"
          value={c.mrr}
          format={{
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0,
          }}
          locale="en-US"
          description="a month"
          icon="sack-dollar"
        />
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Seats in use"
          value={c.seats}
          locale="en-US"
          description={`of ${c.seatLimit}`}
          icon="chair"
          color="link"
        >
          <Progress
            value={c.seats}
            max={c.seatLimit}
            size="small"
            color="primary"
            aria-label="Seats in use"
            mb="0"
          />
        </KpiTile>
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Paid to date"
          value={paid.reduce((sum, i) => sum + i.amount, 0)}
          format={{
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0,
          }}
          locale="en-US"
          description={`${paid.length} ${paid.length === 1 ? 'invoice' : 'invoices'} paid`}
          icon="coins"
          color="info"
        />
      </Column>
      <Column sizeMobile="half" sizeDesktop="one-quarter">
        <KpiTile
          size={narrow ? 'small' : undefined}
          label="Last active"
          value={ago(c.lastActive)}
          description={
            c.status === 'Churned' ? 'before they left' : 'by any member'
          }
          icon="clock"
          color="success"
        />
      </Column>
    </Columns>
  );
}

function Invoices({ data, all = false }: { data: Data; all?: boolean }) {
  const rows = all ? data.invoices : data.invoices.slice(0, 5);
  return (
    <SectionBox
      icon="receipt"
      title="Invoices"
      note="Billed on the 1st of each month"
      flush
    >
      {rows.length === 0 ? (
        <Paragraph px="5" pb="5" textColor="grey">
          No invoices yet: the workspace is on the Free plan or still in its
          trial.
        </Paragraph>
      ) : (
        <Table isFullwidth isResponsive aria-label="Invoices" mb="0">
          <Table.Thead>
            <Table.Tr>
              <Table.Th pl="5">Invoice</Table.Th>
              <Table.Th>Date</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th textAlign="right">Amount</Table.Th>
              {/* A visually hidden name is placed against the nearest
                  positioned box, so the cell is one, and the name stays in
                  the table's scroll box rather than widen the page. */}
              <Table.Th pr="4" relative>
                <Span visibility="sr-only">Download</Span>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map(i => (
              <Table.Tr key={i.id}>
                {/* An invoice's number and date keep whole, so on a phone
                    the table scrolls rather than break them. No helper keeps
                    text to its line, so it's a style. */}
                <Table.Td
                  pl="5"
                  fontFamily="monospace"
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {i.id}
                </Table.Td>
                <Table.Td style={{ whiteSpace: 'nowrap' }}>
                  {day(i.date)}
                </Table.Td>
                <Table.Td>
                  <InvoiceTag status={i.status} />
                </Table.Td>
                <Table.Td textAlign="right" textWeight="semibold">
                  {money(i.amount)}
                </Table.Td>
                <Table.Td pr="4">
                  <IconButton
                    icon="download"
                    aria-label={`Download ${i.id}`}
                    size="small"
                    color="text"
                    onClick={() => saveInvoice(i, data.customer)}
                  />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </SectionBox>
  );
}

function Details({ data }: { data: Data }) {
  const { customer: c, invoices } = data;
  const next = invoices[0];
  return (
    <SectionBox icon="circle-info" title="Details" mb="4">
      {/* Beside each other in the narrow column from a tablet up, and the
          label above its value on a phone, where the value needs the width. */}
      <DescriptionList
        hasDividers
        orientation="horizontal"
        orientationMobile="vertical"
      >
        <DescriptionList.Item
          label="Workspace ID"
          value={
            <Flex alignItems="center" gap="1">
              <Span fontFamily="monospace" textSize="7">
                {c.id}
              </Span>
              <CopyButton
                value={c.id}
                labels={{ copy: 'Copy the workspace ID' }}
                showLabel={false}
                size="small"
                color="text"
              />
            </Flex>
          }
        />
        <DescriptionList.Item
          label="Plan"
          value={`${c.plan}, billed monthly`}
        />
        <DescriptionList.Item
          label="Next invoice"
          value={next ? `Jan 1, 2027, ${money(c.mrr)}` : 'None'}
        />
        <DescriptionList.Item
          label="Payment"
          value={c.mrr ? 'Card ending 0042' : 'None on file'}
        />
        <DescriptionList.Item label="Region" value={c.country} />
        <DescriptionList.Item label="Owner" value={c.owner} />
      </DescriptionList>
    </SectionBox>
  );
}

function Contacts({ data }: { data: Data }) {
  const icons = {
    Owner: 'crown',
    Billing: 'file-invoice-dollar',
    Admin: 'user-shield',
  } as const;
  return (
    <SectionBox icon="address-book" title="Contacts" mb="4">
      {data.contacts.map(person => (
        <Flex key={person.email} alignItems="center" gap="3" mb="3">
          <Avatar name={person.name} size={40} color="link" aria-hidden />
          <Block mb="0" flexGrow="1">
            <Strong>{person.name}</Strong>
            <Paragraph textSize="7" textColor="grey">
              <Icon name={icons[person.role]} size="small" /> {person.role}
            </Paragraph>
          </Block>
          <IconButton
            as="a"
            href={`mailto:${person.email}`}
            icon="envelope"
            aria-label={`Email ${person.name}`}
            size="small"
            color="text"
          />
        </Flex>
      ))}
    </SectionBox>
  );
}

function Notes({ data }: { data: Data }) {
  const saved = useActionData<typeof customerAction>();
  const busy = useNavigation().state === 'submitting';
  return (
    <SectionBox
      icon="note-sticky"
      title="Notes"
      note="Only your team sees these"
    >
      <Form method="post">
        <TextArea
          label="Note"
          labelProps={{ className: 'is-sr-only' }}
          name="note"
          rows={4}
          defaultValue={data.note}
          placeholder="Anything the next person on this account should know"
        />
        <Flex alignItems="center" justifyContent="space-between" gap="2">
          <Paragraph textSize="7" textColor="grey" role="status">
            {saved?.saved ? 'Saved.' : ''}
          </Paragraph>
          <Button type="submit" size="small" color="primary" isLoading={busy}>
            <Icon name="floppy-disk" />
            <Span>Save note</Span>
          </Button>
        </Flex>
      </Form>
    </SectionBox>
  );
}

function Members({ data }: { data: Data }) {
  return (
    <SectionBox
      icon="users"
      title="Members"
      note={`${data.customer.seats} of ${data.customer.seatLimit} seats in use`}
    >
      {data.contacts.map(person => (
        <Flex key={person.email} alignItems="center" gap="3" mb="3">
          <Avatar name={person.name} size="32x32" aria-hidden />
          <Block mb="0">
            <Strong>{person.name}</Strong>
            <Paragraph textSize="7" textColor="grey">
              {person.email}
            </Paragraph>
          </Block>
        </Flex>
      ))}
      <Paragraph textColor="grey" textSize="7">
        And {Math.max(0, data.customer.seats - data.contacts.length)} more
        members.
      </Paragraph>
    </SectionBox>
  );
}

function Activity({ data }: { data: Data }) {
  const { customer: c, invoices } = data;
  return (
    <SectionBox icon="clock-rotate-left" title="Activity">
      <Timeline titleAs="p">
        {invoices.slice(0, 3).map(i => (
          <Timeline.Item
            key={i.id}
            icon="receipt"
            color="info"
            title={`Invoice ${i.id}: ${i.status.toLowerCase()}, ${money(i.amount)}`}
            time={day(i.date)}
          />
        ))}
        <Timeline.Item
          icon="flag"
          color="success"
          title={`Signed up on the ${c.plan} plan`}
          time={day(c.signedUp)}
        />
      </Timeline>
    </SectionBox>
  );
}

// Keyed on the customer, so going from one customer's page to another's
// (from the header's search) starts the page afresh: its tab, the plan
// picker, and the note in its box, which would otherwise keep the last
// customer's text and save it onto this one.
export function CustomerPage() {
  const data = useLoaderData<typeof customerLoader>();
  return <CustomerView key={data.customer.id} />;
}

function CustomerView() {
  const data = useLoaderData<typeof customerLoader>();
  const { revalidate } = useRevalidator();
  const [changing, setChanging] = useState(false);
  return (
    <>
      <Breadcrumb mb="4" aria-label="You are here">
        <li>
          <Link to="/app/customers">
            <Icon name="building" size="small" />
            <span>Customers</span>
          </Link>
        </li>
        <li className="is-active">
          <Link aria-current="page" to={`/app/customers/${data.customer.id}`}>
            {data.customer.name}
          </Link>
        </li>
      </Breadcrumb>
      <Header data={data} onChangePlan={() => setChanging(true)} />
      <Tiles data={data} />
      <Tabs>
        <Tabs.List>
          <Tabs.Tab index={0}>
            <Icon name="chart-line" size="small" />
            <span>Overview</span>
          </Tabs.Tab>
          <Tabs.Tab index={1}>
            <Icon name="receipt" size="small" />
            <span>Invoices</span>
          </Tabs.Tab>
          <Tabs.Tab index={2}>
            <Icon name="users" size="small" />
            <span>Members</span>
          </Tabs.Tab>
          <Tabs.Tab index={3}>
            <Icon name="clock-rotate-left" size="small" />
            <span>Activity</span>
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Content>
          <Tabs.Content.Item index={0}>
            <Columns>
              <Column sizeDesktop="three-fifths">
                <ChartPanel
                  icon="chart-line"
                  title="Daily active members"
                  note="The last thirty days"
                  mb="4"
                >
                  <AreaChart
                    label="Members active each day"
                    data={data.usage}
                    dataKey="day"
                    series={[
                      {
                        name: 'active',
                        label: 'Active members',
                        color: 'primary',
                      },
                    ]}
                    hasGradient
                    height={220}
                  />
                </ChartPanel>
                <Invoices data={data} />
              </Column>
              <Column sizeDesktop="two-fifths">
                <Details data={data} />
                <Contacts data={data} />
                <Notes data={data} />
              </Column>
            </Columns>
          </Tabs.Content.Item>
          <Tabs.Content.Item index={1}>
            <Invoices data={data} all />
          </Tabs.Content.Item>
          <Tabs.Content.Item index={2}>
            <Members data={data} />
          </Tabs.Content.Item>
          <Tabs.Content.Item index={3}>
            <Activity data={data} />
          </Tabs.Content.Item>
        </Tabs.Content>
      </Tabs>
      <PlanPicker
        ids={changing ? [data.customer.id] : null}
        current={data.customer.plan}
        onClose={() => setChanging(false)}
        onChanged={revalidate}
      />
    </>
  );
}
