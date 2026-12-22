import { useState } from 'react';
import { Link } from 'react-router';
import { BarChart } from '@allxsmith/bestax-charts';
import {
  Button,
  DataTable,
  Flex,
  Icon,
  IconButton,
  Notification,
  NumberFormatter,
  Paragraph,
  RadioCard,
  Radios,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { ChartNote, ChartPanel } from '../../blocks/chart-panel';
import { useSession } from '../../blocks/auth-kit';
import { saveFile } from '../../blocks/file-save';
import {
  DEMO_PAID,
  planById,
  priceOf,
  readPick,
  whoOf,
  renewsOn,
} from '../../account/plans.ts';
import { RECEIPTS, SPEND, type Receipt } from '../../app/data.ts';
import { PERSON } from '../../chat/seed.ts';
import { Panel, Row } from '../../composites/app/Page.tsx';
import { SettingsShell } from '../../composites/app/SettingsShell.tsx';

const USD = { style: 'currency', currency: 'USD' } as const;

/** A receipt as a text file, marked as the demo's. */
function saveReceipt(receipt: Receipt, card: string) {
  const lines = [
    'SKIMSTONE',
    'Receipt (demo: no payment was taken)',
    '',
    `Receipt   ${receipt.id}`,
    `Date      ${receipt.date}`,
    `For       ${PERSON.name}`,
    `Item      ${receipt.what}`,
    `Paid with Test card ending ${card}`,
    `Total     $${receipt.amount.toFixed(2)}`,
    '',
    'Skimstone is a made-up product. This file is part of a demo.',
  ];
  saveFile(
    `skimstone-receipt-${receipt.id}.txt`,
    lines.join('\n'),
    'text/plain'
  );
}

/**
 * Billing: the plan and when it renews, how it is paid, what has been paid
 * so far, and each receipt to save. Nothing here charges anyone.
 */
export function SettingsBilling() {
  // The plan paid for in this visit, or the demo's own: Plus by the month.
  const session = useSession();
  const [paid] = useState(() => readPick(whoOf(session)).paid);
  const pick = paid ?? DEMO_PAID;
  const plan = planById(pick.plan);
  // A plan paid for in the visit is the newest receipt, the one checkout
  // showed. The demo's own receipts stand otherwise.
  const receipts = paid
    ? [
        {
          ...RECEIPTS[0],
          what: `${plan.name}, ${pick.cycle}`,
          amount: priceOf(plan, pick.cycle),
        },
        ...RECEIPTS.slice(1),
      ]
    : RECEIPTS;
  const [cycle, setCycle] = useState<string>(pick.cycle);
  const [told, setTold] = useState(true);
  return (
    <SettingsShell>
      {told && (
        <Notification
          color="info"
          isLight
          hasDelete
          onDelete={() => setTold(false)}
        >
          This is a demo. No card is stored and no payment is ever taken.
        </Notification>
      )}

      <Panel
        icon="gem"
        title="Your plan"
        actions={
          <Button as={Link} to="/plan" size="small">
            Change plan
          </Button>
        }
      >
        <Flex alignItems="baseline" gap="3" flexWrap="wrap" mb="2">
          <Title as="p" size="3" mb="0">
            {plan.name}
          </Title>
          <Paragraph textSize="5" mb="0">
            <NumberFormatter
              value={priceOf(plan, pick.cycle)}
              format={{ ...USD, maximumFractionDigits: 0 }}
            />{' '}
            a {pick.cycle === 'yearly' ? 'year' : 'month'}
          </Paragraph>
          <Tag color="success" isLight isRounded>
            Active
          </Tag>
        </Flex>
        <Paragraph textColor="grey" mb="4">
          Renews {renewsOn(pick.cycle)}.
        </Paragraph>
        <Radios
          label="Billed"
          name="billing-cycle"
          value={cycle}
          onChange={setCycle}
        >
          <RadioCard
            value="monthly"
            title="Monthly"
            description={`$${plan.monthly} a month, cancel any time.`}
          />
          <RadioCard
            value="yearly"
            title="Yearly"
            description={`$${plan.monthly * 10} a year, two months free.`}
          />
        </Radios>
        {cycle !== pick.cycle && (
          <Paragraph textSize="7" textColor="grey" mt="2" mb="0">
            {cycle === 'yearly' ? 'Yearly' : 'Monthly'} billing would start at
            the next renewal, {renewsOn(pick.cycle)}.
          </Paragraph>
        )}
      </Panel>

      <Panel icon="credit-card" title="Payment">
        <Row
          label={`Test card ending ${pick.card}`}
          help="A demo card. Nothing is ever charged to it."
        >
          <Button size="small" as={Link} to="/checkout?card=change">
            Update
          </Button>
        </Row>
        <Row
          label="Receipts go to"
          help={session?.user.email ?? 'your account’s address'}
        >
          <Button size="small" as={Link} to="/app/account/security">
            Change it in Account and security
          </Button>
        </Row>
      </Panel>

      <ChartPanel
        icon="chart-simple"
        title="Paid each month"
        note="The last six months, in dollars."
        hasShadow={false}
        className="is-outlined"
      >
        <BarChart
          label="What was paid in each of the last six months, in dollars"
          data={SPEND}
          dataKey="month"
          series={[{ name: 'paid', label: 'Paid', color: 'success' }]}
          valueFormatter={value => `$${value}`}
          height={160}
        />
        <ChartNote>Figures are made up for the demo.</ChartNote>
      </ChartPanel>

      <Panel icon="receipt" title="Receipts">
        <DataTable
          caption="Receipts, newest first"
          data={receipts}
          getRowId={row => row.id}
          pageSize={3}
          isFullwidth
          isHoverable
          isResponsive
          columns={[
            { id: 'date', header: 'Date', isRowHeader: true },
            { id: 'what', header: 'For' },
            {
              id: 'amount',
              header: 'Amount',
              align: 'right',
              sortable: true,
              cell: row => (
                <>
                  <NumberFormatter value={row.amount} format={USD} />{' '}
                  <Span textSize="7" textColor="grey">
                    (demo)
                  </Span>
                </>
              ),
            },
            {
              id: 'save',
              header: 'Save',
              align: 'right',
              cell: row => (
                <IconButton
                  icon={<Icon name="download" />}
                  size="small"
                  aria-label={`Save the receipt for ${row.date}`}
                  // The visit's payment is the newest row. The older rows
                  // were paid by the demo's own card.
                  onClick={() =>
                    saveReceipt(
                      row,
                      paid && row.id === receipts[0].id
                        ? (paid.paidWith ?? paid.card)
                        : DEMO_PAID.card
                    )
                  }
                />
              ),
            },
          ]}
        />
      </Panel>
    </SettingsShell>
  );
}
