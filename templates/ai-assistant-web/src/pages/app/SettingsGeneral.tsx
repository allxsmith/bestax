import { useState, type CSSProperties } from 'react';
import {
  Block,
  Button,
  Buttons,
  Cascader,
  ColorPicker,
  ColorSwatch,
  Combobox,
  Dialog,
  Flex,
  Icon,
  LocaleProvider,
  NumberFormatter,
  Paragraph,
  Popover,
  Radio,
  Radios,
  SegmentedControl,
  Select,
  Slider,
  Span,
  Switch,
  TimeRangeInput,
  Toast,
  type TimeRangeValue,
} from '@allxsmith/bestax-bulma';
import { useColorMode, type ColorMode } from '../../blocks/color-scheme';
import { saveFile } from '../../blocks/file-save';
import { LANGUAGES } from '../../app/data.ts';
import { MODELS } from '../../chat/seed.ts';
import { useChats } from '../../chat/store.tsx';
import { Panel, Row } from '../../composites/app/Page.tsx';
import { SettingsShell } from '../../composites/app/SettingsShell.tsx';
import { useSettings, type Settings } from '../../settings.tsx';
import { useVisitState } from '../../visit.tsx';

/** Accent colors to pick from. They're data: the picker shows each. */
const ACCENTS = [
  { color: '#1e6c99', label: 'Lake' },
  { color: '#2f7d5b', label: 'Moss' },
  { color: '#8a5a2b', label: 'Driftwood' },
  { color: '#7a4b94', label: 'Heather' },
  { color: '#b2452f', label: 'Rosehip' },
];

const ZONES = [
  'Africa/Lagos',
  'America/Chicago',
  'America/Sao_Paulo',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Europe/Berlin',
  'Europe/London',
  'Europe/Madrid',
];

const TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
});

const at = (hours: number, minutes = 0) =>
  new Date(2026, 11, 20, hours, minutes);

/**
 * General settings: how the app looks, how a chat behaves, the language it
 * is written in, and what is kept. Each control saves as it changes.
 */
export function SettingsGeneral() {
  const { settings, set } = useSettings();
  const { mode, setMode } = useColorMode();
  const store = useChats();
  // Kept for the visit, so they are as they were left after another page.
  const [zone, setZone] = useVisitState<string | null>(
    'general:zone',
    'Europe/London'
  );
  const [quiet, setQuiet] = useVisitState('general:quiet', false);
  const [hours, setHours] = useVisitState<TimeRangeValue>('general:hours', [
    at(22),
    at(7),
  ]);
  const [from, until] = hours;
  // Only the time of day counts, and an end at the start is a whole day later.
  const overnight = from && until && TIME.format(until) <= TIME.format(from);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<string>();

  const exportAll = () => {
    const data = {
      exported: new Date().toISOString(),
      note: 'A demo export from Skimstone. Nothing here left your browser.',
      settings,
      region: { timeZone: zone },
      quietHours: {
        on: quiet,
        from: from ? TIME.format(from) : null,
        until: until ? TIME.format(until) : null,
      },
      chats: store.chats.map(chat => ({
        ...chat,
        messages: store.threadOf(chat.id),
      })),
    };
    saveFile(
      'skimstone-export.json',
      JSON.stringify(data, null, 2),
      'application/json'
    );
    setNote('Your chats were saved as a file');
  };

  return (
    <SettingsShell>
      <Panel icon="palette" title="Appearance">
        <Row label="Theme" help="System follows your device.">
          <SegmentedControl
            aria-label="Theme"
            size="small"
            value={mode}
            onChange={value => setMode(value as ColorMode)}
          >
            <SegmentedControl.Segment value="system">
              System
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="light">
              Light
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="dark">
              Dark
            </SegmentedControl.Segment>
          </SegmentedControl>
        </Row>
        <Row label="Accent" help="The color your own messages are marked with.">
          <Popover
            position="auto"
            appendToBody
            ariaLabel="Pick an accent"
            trigger={
              <Button size="small">
                <ColorSwatch color={settings.accent} size="small" isRounded />
                <Span ml="2">Change</Span>
              </Button>
            }
          >
            {/* It scrolls on a short screen, so all of it can be reached. */}
            <Popover.Body
              style={{
                maxWidth: 'calc(100vw - 5rem)',
                maxHeight: 'max(12rem, 100vh - 26rem)',
                overflowY: 'auto',
              }}
            >
              <ColorPicker
                label="Accent"
                format="hex"
                value={settings.accent}
                onChange={accent => set({ accent })}
                swatches={ACCENTS}
              />
            </Popover.Body>
            <Popover.Footer>
              <Popover.Close size="small">Done</Popover.Close>
            </Popover.Footer>
          </Popover>
        </Row>
        <Row label="Reading size" help="How large a reply's text is.">
          <Flex style={{ flex: '0 1 16rem', minWidth: '12rem' }}>
            <Slider
              ariaLabel="Reading size"
              min={85}
              max={130}
              step={5}
              value={settings.textSize}
              onChange={(textSize: number) => set({ textSize })}
              formatOutput={value => `${value}%`}
              showOutput
              fieldClassName="is-flex-grow-1"
            />
          </Flex>
        </Row>
      </Panel>

      <Panel icon="comments" title="Chat">
        <Row label="Default model" help="What a new chat starts with.">
          <Select
            aria-label="Default model"
            value={settings.defaultModel}
            onChange={event => set({ defaultModel: event.target.value })}
          >
            {MODELS.map(model => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </Select>
        </Row>
        <Radios
          label="Sending"
          name="send-with"
          value={settings.sendWithEnter ? 'enter' : 'modifier'}
          onChange={value => set({ sendWithEnter: value === 'enter' })}
        >
          <Radio value="enter">
            {' '}
            Enter sends, Shift and Enter adds a line{' '}
          </Radio>
          <Radio value="modifier">
            {' '}
            Enter adds a line, Ctrl and Enter sends{' '}
          </Radio>
        </Radios>
        <Row
          label="Keep the thinking open"
          help="Leave each reply's thinking showing once the answer starts."
        >
          <Switch
            color="primary"
            aria-label="Keep the thinking open"
            checked={settings.keepThinkingOpen}
            onChange={event => set({ keepThinkingOpen: event.target.checked })}
          />
        </Row>
      </Panel>

      <Panel icon="globe" title="Language and region">
        <Cascader
          label="Language"
          data={LANGUAGES}
          value={settings.language}
          onChange={language => language && set({ language })}
          // Two columns side by side fit a phone, however narrow.
          style={
            {
              '--bulma-cascader-column-width': 'min(11rem, (100vw - 4rem) / 2)',
            } as CSSProperties
          }
        />
        <Combobox
          label="Time zone"
          placeholder="Search time zones"
          data={ZONES}
          value={zone}
          onChange={(value: string | null) => setZone(value)}
          empty="No time zone matches"
        />
        <LocaleProvider locale={settings.language}>
          <Paragraph textSize="7" textColor="grey" mb="4">
            Numbers will read like{' '}
            <NumberFormatter value={1234567.5} textColor="current" /> and prices
            like{' '}
            <NumberFormatter
              value={18}
              locale={settings.language}
              format={{ style: 'currency', currency: 'USD' }}
            />
            .
          </Paragraph>
        </LocaleProvider>
        <Switch
          color="primary"
          checked={quiet}
          onChange={event => setQuiet(event.target.checked)}
        >
          Hold notifications during quiet hours
        </Switch>
        <Block mt="4" style={{ maxWidth: '26rem' }}>
          <TimeRangeInput
            label="Quiet hours"
            value={hours}
            onChange={setHours}
            disabled={!quiet}
            allowOvernight
            hourFormat="12"
            format="h:mm A"
            locale="en-US"
            mobileNative={false}
            // One icon rather than two, so both times fit on a narrow phone.
            iconLeftName=""
            triggerIconName="clock"
            message={
              overnight &&
              (until.getHours() < 12
                ? 'Ends the next morning.'
                : 'Ends the next day.')
            }
          />
        </Block>
      </Panel>

      <Panel icon="shield-halved" title="Privacy and your data">
        <Row
          label="Help improve Skimstone"
          help="Let your chats be used to make the models better. Off unless you turn it on."
        >
          <Switch
            color="primary"
            aria-label="Help improve Skimstone"
            checked={settings.improve}
            onChange={event => set({ improve: event.target.checked })}
          />
        </Row>
        <Row label="Keep chats" help="Older chats are deleted for you.">
          <Select
            aria-label="Keep chats"
            value={settings.keepFor}
            onChange={event =>
              set({ keepFor: event.target.value as Settings['keepFor'] })
            }
          >
            <option value="forever">Until I delete them</option>
            <option value="90">For 90 days</option>
            <option value="30">For 30 days</option>
          </Select>
        </Row>
        <Row
          label="Your chats"
          help="Export saves every chat and setting as one JSON file."
        >
          <Buttons mb="0">
            <Button onClick={exportAll}>
              <Icon name="download" />
              <span>Export</span>
            </Button>
            <Button color="danger" isOutlined onClick={() => setAsking(true)}>
              <Icon name="trash" />
              <span>Delete all chats</span>
            </Button>
          </Buttons>
        </Row>
      </Panel>

      <Dialog
        isOpen={asking}
        type="danger"
        title="Delete all chats?"
        message="Every chat goes for good, with its shared links. Your settings and memories stay. This can't be undone."
        confirmText="Delete all chats"
        focusCancel
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          store.clear();
          setAsking(false);
          setNote('All chats were deleted');
        }}
      />
      {note && (
        <Toast
          message={note}
          position="bottom-center"
          duration={3000}
          onClose={() => setNote(undefined)}
        />
      )}
    </SettingsShell>
  );
}
