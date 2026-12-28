import { useState, type FormEvent } from 'react';
import { useLoaderData } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Select,
  Span,
} from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import {
  Callout,
  PageHeader,
  SavedSwitch,
  StatusTag,
  dollars,
  typedAmount,
  useChange,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { bankApi } from '../api';
import { AmountField } from '../composites/AmountField';
import {
  ALERTS,
  ALERT_GROUPS,
  WAYS,
  takes,
  type AlertId,
  type AlertInfo,
  type AlertRule,
  type Figures,
  type Notice,
} from '../data/alerts';

export const alertsLoader = () => bankApi.alerts();

/** What the bank tells the customer about, how, and what it said lately. */
export function Alerts() {
  const { rules, notices } = useLoaderData<typeof alertsLoader>();
  const { busy, error, run } = useChange();
  const [open, setOpen] = useState<AlertId>();
  const [said, setSaid] = useState('');
  const unread = notices.filter(notice => notice.unread).length;
  const shown = ALERTS.find(({ id }) => id === open);
  const markRead = async () => {
    if (!(await run(bankApi.markRead))) return;
    setSaid('Every alert is read.');
    // The button pressed is gone, so the list takes the focus.
    document.getElementById('lately')?.focus();
  };
  return (
    <>
      <PageHeader
        title="Alerts"
        description="What we tell you about, and how."
        actions={
          unread > 0 && (
            <Button isLoading={busy} onClick={() => void markRead()}>
              <Icon name="check-double" />
              <Span>Mark all read</Span>
            </Button>
          )
        }
      />
      {error && <Callout color="danger" title={error} role="alert" />}
      {said && (
        <Callout color="success" icon="check" title={said} role="status" />
      )}
      <Columns>
        <Column sizeDesktop="three-fifths">
          {ALERT_GROUPS.map(({ title, icon, alerts }) => (
            <SectionBox key={title} icon={icon} title={title} mb="4">
              {alerts.map((alert, at) => (
                <Block key={alert.id} mb="0">
                  {at > 0 && <Divider my="4" />}
                  <AlertRow
                    alert={alert}
                    rule={rules[alert.id]}
                    onChange={() => {
                      setSaid('');
                      setOpen(alert.id);
                    }}
                  />
                </Block>
              ))}
            </SectionBox>
          ))}
          <Paragraph textSize="7" textColor="grey">
            A sign-in from a new device always reaches you in the app. This is a
            demo, so no real message is sent.
          </Paragraph>
        </Column>
        <Column sizeDesktop="two-fifths">
          <Lately notices={notices} unread={unread} />
        </Column>
      </Columns>
      {shown?.figure && (
        <FigureDialog
          alert={shown}
          figure={shown.figure}
          at={rules[shown.id].at ?? 0}
          onClose={() => setOpen(undefined)}
          onSaved={words => {
            setOpen(undefined);
            setSaid(words);
          }}
        />
      )}
    </>
  );
}

function AlertRow({
  alert: { id, title, when, figure, always },
  rule,
  onChange,
}: {
  alert: AlertInfo;
  rule: AlertRule;
  onChange: () => void;
}) {
  return (
    <Flex alignItems="center" flexWrap="wrap" gap="3">
      <Block mb="0" flexGrow="1" style={{ flexBasis: '13rem' }}>
        <Paragraph textWeight="medium">{title}</Paragraph>
        <Flex alignItems="center" flexWrap="wrap" columnGap="2">
          <Span textSize="7" textColor="grey">
            {when(rule.at ?? 0)}
          </Span>
          {figure && (
            <Button
              size="small"
              color="ghost"
              p="0"
              aria-label={`Change ${title}`}
              onClick={onChange}
            >
              Change
            </Button>
          )}
        </Flex>
      </Block>
      <Flex role="group" aria-label={title} gap="4">
        {WAYS.map(({ id: way, name, by }) => (
          <Flex key={way} flexDirection="column" gap="1">
            <Span textSize="7" textColor="grey" aria-hidden="true">
              {name}
            </Span>
            <SavedSwitch
              checked={rule.on[way]}
              label={`${title} ${by}`}
              disabled={always === way}
              onSave={on => bankApi.setAlertWay({ id, way, on })}
            />
          </Flex>
        ))}
      </Flex>
    </Flex>
  );
}

function FigureDialog({
  alert,
  figure,
  at,
  onClose,
  onSaved,
}: {
  alert: AlertInfo;
  figure: Figures;
  at: number;
  onClose: () => void;
  onSaved: (said: string) => void;
}) {
  const { busy, error, run } = useChange();
  const [text, setText] = useState(String(at));
  const [tried, setTried] = useState(false);
  const value = typedAmount(text);
  const problem = takes(figure, value)
    ? undefined
    : figure.kind === 'money' && value > figure.most
      ? `Give ${dollars(figure.most)} or less.`
      : 'Give whole dollars, such as 500.';
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (problem) {
      document.getElementById('alert-figure')?.focus();
      return;
    }
    if (await run(() => bankApi.setAlertFigure({ id: alert.id, at: value }))) {
      onSaved(`${alert.title}: ${alert.when(value)}.`);
    }
  };
  return (
    <AccountDialog
      icon="bell"
      title={alert.title}
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button type="submit" form="alert" color="primary" isLoading={busy}>
            Save
          </Button>
        </DialogActions>
      }
    >
      <form id="alert" noValidate onSubmit={event => void save(event)}>
        {error && <Callout color="danger" title={error} role="alert" />}
        {figure.kind === 'money' ? (
          <AmountField
            placeholder="0"
            id="alert-figure"
            label={figure.label}
            value={text}
            onChange={setText}
            problem={tried ? problem : undefined}
          />
        ) : (
          <Select
            id="alert-figure"
            label={figure.label}
            isExpanded
            isFullwidth
            value={text}
            onChange={event => setText(event.target.value)}
          >
            {figure.picks.map(({ value: pick, words }) => (
              <option key={pick} value={pick}>
                {words}
              </option>
            ))}
          </Select>
        )}
      </form>
    </AccountDialog>
  );
}

function Lately({ notices, unread }: { notices: Notice[]; unread: number }) {
  return (
    <SectionBox
      id="lately"
      tabIndex={-1}
      icon="inbox"
      title="Lately"
      note={unread ? `${unread} new` : 'Nothing new'}
      flush
      pb="3"
    >
      <Block role="list" mb="0">
        {notices.map(notice => (
          <Flex
            key={notice.id}
            role="listitem"
            alignItems="flex-start"
            gap="3"
            px="5"
            py="3"
          >
            <Icon name={notice.icon} textColor="grey" />
            <Block mb="0" flexGrow="1" style={{ minWidth: 0 }}>
              <Paragraph textWeight={notice.unread ? 'semibold' : undefined}>
                {notice.text}
              </Paragraph>
              <Flex alignItems="center" gap="2">
                <Span textSize="7" textColor="grey">
                  {notice.when}
                </Span>
                {notice.unread && <StatusTag color="info">New</StatusTag>}
              </Flex>
            </Block>
          </Flex>
        ))}
      </Block>
    </SectionBox>
  );
}
