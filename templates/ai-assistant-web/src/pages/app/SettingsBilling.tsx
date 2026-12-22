import { useState } from 'react';
import { Link } from 'react-router';
import { BarChart } from '@allxsmith/bestax-charts';
import {
  Button,
  Buttons,
  DataTable,
  Dialog,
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
  isDemoAccount,
  planById,
  priceOf,
  readPick,
  savePick,
  usePaid,
  whoOf,
  renewsOn,
} from '../../account/plans.ts';
import { RECEIPTS, spendOf, type Receipt } from '../../app/data.ts';
import { Panel, Row } from '../../composites/app/Page.tsx';
import { SettingsShell } from '../../composites/app/SettingsShell.tsx';

const USD = { style: 'currency', currency: 'USD' } as const;

/** A receipt as a text file, marked as the demo's. */
function saveReceipt(receipt: Receipt, card: string, name: string) {
  const lines = [
    'SKIMSTONE',
    'Receipt (demo: no payment was taken)',
    '',
    `Receipt   ${receipt.id}`,
    `Date      ${receipt.date}`,
    `For       ${name}`,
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
  const session = useSession();
  const pick = usePaid();
  const plan = planById(pick.plan);
  const isFree = plan.monthly === 0;
  // The plan's own payment is the newest receipt, the one checkout showed.
  // The demo's account has its earlier ones too, and a new account has none.
  const receipts = [
    ...(isFree
      ? []
      : [
          {
            ...RECEIPTS[0],
            what: `${plan.name}, ${pick.cycle}`,
            amount: priceOf(plan, pick.cycle),
          },
        ]),
    ...(isDemoAccount(session) ? RECEIPTS.slice(1) : []),
  ];
  const [asking, setAsking] = useState(false);
  /** Ends the plan at its renewal, or keeps it going. */
  const setIsEnding = (isEnding: boolean) => {
    const who = whoOf(session);
    savePick({ ...readPick(who), paid: { ...pick, isEnding } }, who);
    setAsking(false);
  };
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
          <Buttons mb="0">
            <Button as={Link} to="/plan" size="small">
              Change plan
            </Button>
            {!isFree &&
              (pick.isEnding ? (
                <Button
                  size="small"
                  color="primary"
                  onClick={() => setIsEnding(false)}
                >
                  Keep {plan.name}
                </Button>
              ) : (
                <Button size="small" onClick={() => setAsking(true)}>
                  Cancel plan
                </Button>
              ))}
          </Buttons>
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
          <Tag color={pick.isEnding ? 'warning' : 'success'} isLight isRounded>
            {pick.isEnding ? 'Ending' : 'Active'}
          </Tag>
        </Flex>
        <Paragraph textColor="grey" mb={isFree || pick.isEnding ? '0' : '4'}>
          {isFree
            ? plan.line
            : pick.isEnding
              ? `Ends ${renewsOn(pick.cycle)}, and Free takes over then. Nothing more is charged.`
              : `Renews ${renewsOn(pick.cycle)}.`}
        </Paragraph>
        {!isFree && !pick.isEnding && (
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
        )}
        {!isFree && !pick.isEnding && cycle !== pick.cycle && (
          <Paragraph textSize="7" textColor="grey" mt="2" mb="0">
            {cycle === 'yearly' ? 'Yearly' : 'Monthly'} billing would start at
            the next renewal, {renewsOn(pick.cycle)}.
          </Paragraph>
        )}
      </Panel>

      <Panel icon="credit-card" title="Payment">
        {!isFree && (
          <Row
            label={`Test card ending ${pick.card}`}
            help="A demo card. Nothing is ever charged to it."
          >
            {!pick.isEnding && (
              <Button size="small" as={Link} to="/checkout?card=change">
                Update
              </Button>
            )}
          </Row>
        )}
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
          data={spendOf(receipts)}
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
          empty="No receipts yet. Free costs nothing."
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
                  // The plan's payment is the newest row. The older rows
                  // were paid by the demo's own card.
                  onClick={() =>
                    saveReceipt(
                      row,
                      !isFree && row.id === receipts[0].id
                        ? (pick.paidWith ?? pick.card)
                        : DEMO_PAID.card,
                      session?.user.name ?? 'you'
                    )
                  }
                />
              ),
            },
          ]}
        />
      </Panel>

      <Dialog
        isOpen={asking}
        type="warning"
        title={`Cancel ${plan.name}?`}
        message={`You keep ${plan.name} until ${renewsOn(pick.cycle)}. Then you're on Free, with your chats and files as they are.`}
        confirmText="Cancel plan"
        cancelText="Keep it"
        onConfirm={() => setIsEnding(true)}
        onCancel={() => setAsking(false)}
      />
    </SettingsShell>
  );
}
