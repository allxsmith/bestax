// A dashboard's bar: the dates it covers over its title, the live clock, the
// time range and the refresh interval, then its variables, which narrow
// every panel, and the layout's Edit button. On a phone the variables fold
// into one button, which opens them in a modal.
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  Badge,
  Block,
  Button,
  CopyButton,
  Dropdown,
  Field,
  Flex,
  Icon,
  IconButton,
  Modal,
  Paragraph,
  Select,
  Span,
  Strong,
  Tag,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { PaleNotice, PaleTag } from '../pale-tones';
import { RangePicker } from './RangePicker.tsx';
import {
  REFRESH_CHOICES,
  formatClock,
  formatWindow,
  useDashboard,
} from './state.tsx';
import { useWide } from './useWide.ts';

type Status = 'success' | 'warning' | 'danger';

export interface VariableOption {
  value: string;
  /** What the option says, where that isn't its value. */
  label?: string;
  /** A few words beside it, such as a host's load. */
  note?: string;
  /** A dot before it, such as a host's health. */
  status?: Status;
}

/** A variable: a choice that narrows every panel, such as the host. */
export interface DashVariable {
  /** Names the variable, as its select's `name`. */
  id: string;
  label: string;
  value: string;
  options: VariableOption[];
  onChange: (value: string) => void;
}

/** A refresh interval in words, as `10s` or `5m`. */
const every = (seconds: number) =>
  seconds < 60 ? `${seconds}s` : `${seconds / 60}m`;

/** The page's address, kept up with as its hash or a router changes it. */
const useAddress = () =>
  useSyncExternalStore(
    onChange => {
      window.addEventListener('hashchange', onChange);
      window.addEventListener('popstate', onChange);
      return () => {
        window.removeEventListener('hashchange', onChange);
        window.removeEventListener('popstate', onChange);
      };
    },
    () => window.location.href,
    () => ''
  );

/**
 * The live clock's switch: pressed while the figures tick, up once they're
 * paused. Its name stays the same, since the pressed state says which.
 */
function LiveSwitch() {
  const { live, pause, resume } = useDashboard();
  return (
    <ToggleButton
      size="small"
      isRounded
      color="success"
      pressed={live}
      onPressedChange={pressed => (pressed ? resume() : pause())}
      title={live ? 'Pause the live figures' : 'Resume the live figures'}
    >
      <Badge dot pulse={live} color={live ? 'white' : 'warning'} mr="2" />
      <Span>Live</Span>
      <Icon name={live ? 'pause' : 'play'} ml="1" />
    </ToggleButton>
  );
}

/** Refresh now, and how often: a button joined to the interval's menu. */
function RefreshPicker() {
  const { live, refresh, setRefresh, refreshNow } = useDashboard();
  const wide = useWide('tablet');
  const shown = live ? every(refresh) : 'Off';
  return (
    <Field hasAddons mb="0" role="group" aria-label="Refresh">
      <Field.Control>
        <IconButton
          icon="rotate-right"
          aria-label="Refresh now"
          onClick={refreshNow}
        />
      </Field.Control>
      <Field.Control>
        <Dropdown right label={live && wide ? `Every ${shown}` : shown}>
          <Dropdown.Item
            as="button"
            active={!live}
            onClick={() => setRefresh(0)}
          >
            Off, paused
          </Dropdown.Item>
          {REFRESH_CHOICES.map(seconds => (
            <Dropdown.Item
              key={seconds}
              as="button"
              active={live && refresh === seconds}
              onClick={() => setRefresh(seconds)}
            >
              Every {every(seconds)}
            </Dropdown.Item>
          ))}
        </Dropdown>
      </Field.Control>
    </Field>
  );
}

function Dot({ status }: { status: Status }) {
  return <Badge dot color={status} mr="2" />;
}

/** A variable from a tablet up: its name joined to a menu of its options. */
function VariableField({ variable }: { variable: DashVariable }) {
  const chosen = variable.options.find(
    option => option.value === variable.value
  );
  return (
    <Field hasAddons mb="0">
      <Field.Control>
        <Button isStatic size="small">
          {variable.label}
        </Button>
      </Field.Control>
      <Field.Control>
        <Dropdown
          className="dashboard-variable"
          label={
            <>
              {chosen?.status && <Dot status={chosen.status} />}
              <Span>
                <Span visibility="sr-only">{variable.label}: </Span>
                {chosen?.label ?? variable.value}
              </Span>
            </>
          }
        >
          {variable.options.map(option => (
            <Dropdown.Item
              key={option.value}
              as="button"
              active={option.value === variable.value}
              onClick={() => variable.onChange(option.value)}
            >
              <Flex alignItems="center">
                {option.status && <Dot status={option.status} />}
                <Span flexGrow="1">{option.label ?? option.value}</Span>
                {option.note && (
                  <Span textSize="7" ml="4">
                    {option.note}
                  </Span>
                )}
              </Flex>
            </Dropdown.Item>
          ))}
        </Dropdown>
      </Field.Control>
    </Field>
  );
}

/** A phone's variables: one button, and a modal with a select for each. */
function VariablesButton({ variables }: { variables: DashVariable[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon name="sliders" />
        <Span>Variables</Span>
        <PaleTag color="link" isRounded ml="2">
          {variables.length}
        </PaleTag>
      </Button>
      <Modal
        active={open}
        onClose={() => setOpen(false)}
        type="card"
        modalCardTitle="Variables"
        ariaCloseLabel="Close the variables"
        modalCardFoot={
          <Button color="primary" isFullwidth onClick={() => setOpen(false)}>
            Show the panels
          </Button>
        }
      >
        {variables.map(variable => (
          <Select
            key={variable.id}
            name={variable.id}
            label={variable.label}
            value={variable.value}
            onChange={event => variable.onChange(event.target.value)}
            isFullwidth
          >
            {variable.options.map(option => (
              <option key={option.value} value={option.value}>
                {option.label ?? option.value}
                {option.note ? ` (${option.note})` : ''}
              </option>
            ))}
          </Select>
        ))}
      </Modal>
    </>
  );
}

export interface DashBarProps {
  /** The dashboard's title, the page's `h1`. */
  title: ReactNode;
  /** One line under the title. */
  description?: ReactNode;
  /** The choices that narrow every panel, such as an environment and a host. */
  variables?: DashVariable[];
  /** Buttons of the dashboard's own, after the variables. */
  actions?: ReactNode;
}

export function DashBar({
  title,
  description,
  variables = [],
  actions,
}: DashBarProps) {
  const { from, to, quick, window, live, resume, editing } = useDashboard();
  const { startEditing, stopEditing, changeLayout } = useDashboard();
  const wide = useWide('tablet');
  const address = useAddress();
  return (
    <Block mb="5">
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="4"
      >
        <Block mb="0" flexGrow="1">
          <Flex
            alignItems="center"
            flexWrap="wrap"
            gap="2"
            textSize="7"
            textColor="grey"
            mb="1"
          >
            <Icon name="clock" size="small" />
            <Span>{formatWindow(from, to)}</Span>
            <Tag>
              {quick?.label ??
                (window.end === undefined ? 'To now' : 'A range of your own')}
            </Tag>
          </Flex>
          <Title as="h1" textSize="4" mb="1">
            {title}
          </Title>
          {description && <Paragraph textColor="grey">{description}</Paragraph>}
        </Block>
        <Flex
          alignItems="center"
          flexWrap="wrap"
          gap="2"
          style={{ maxWidth: '100%' }}
        >
          <LiveSwitch />
          <RangePicker />
          <RefreshPicker />
        </Flex>
      </Flex>
      <Flex alignItems="center" flexWrap="wrap" gap="2" mt="4">
        {wide
          ? variables.map(variable => (
              <VariableField key={variable.id} variable={variable} />
            ))
          : variables.length > 0 && <VariablesButton variables={variables} />}
        <Flex flexGrow="1" />
        {actions}
        {!editing && (
          <Button size="small" displayTouch="none" onClick={startEditing}>
            <Icon name="pen-to-square" />
            <Span>Edit layout</Span>
          </Button>
        )}
        <CopyButton
          value={address}
          size="small"
          labels={{ copy: 'Copy link', copied: 'Link copied' }}
        />
      </Flex>
      {!live && (
        <PaleNotice color="warning" mt="4" mb="0" p="3">
          <Flex alignItems="center" flexWrap="wrap" gap="3">
            <Icon name="circle-pause" />
            <Span flexGrow="1">
              {window.end === undefined
                ? `Paused at ${formatClock(to)} UTC. The panels keep these figures until you resume.`
                : 'Looking back at a range that has ended, so the figures hold still.'}
            </Span>
            <Button size="small" onClick={resume}>
              <Icon name="play" />
              <Span>Resume live</Span>
            </Button>
          </Flex>
        </PaleNotice>
      )}
      {editing && (
        <PaleNotice color="primary" mt="4" mb="0" p="3">
          <Flex alignItems="center" gap="3">
            <Icon name="table-cells-large" />
            <Block mb="0" flexGrow="1">
              <Strong>Editing the layout</Strong>
              <Paragraph>
                Drag the bar between two panels to resize them, or focus it and
                use the arrow keys. The arrows on a panel and on a row move it.
                The layout stays in this browser.
              </Paragraph>
            </Block>
            <Flex gap="2" flexShrink="0">
              <Button
                size="small"
                color="text"
                onClick={() => changeLayout(() => ({}))}
              >
                <Icon name="rotate-left" />
                <Span>Reset to the default</Span>
              </Button>
              <Button size="small" onClick={() => stopEditing(false)}>
                Cancel
              </Button>
              <Button
                size="small"
                color="primary"
                onClick={() => stopEditing(true)}
              >
                <Icon name="check" />
                <Span>Save the layout</Span>
              </Button>
            </Flex>
          </Flex>
        </PaleNotice>
      )}
    </Block>
  );
}
