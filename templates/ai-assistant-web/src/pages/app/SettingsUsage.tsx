import { useState } from 'react';
import { AreaChart, BarChart, PieChart } from '@allxsmith/bestax-charts';
import {
  Block,
  Calendar,
  Column,
  Columns,
  DateInput,
  Flex,
  Icon,
  NumberFormatter,
  Paragraph,
  Progress,
  RingProgress,
  Span,
  StatusRegion,
  Tag,
} from '@allxsmith/bestax-bulma';
import { ChartNote, ChartPanel } from '../../blocks/chart-panel';
import { DAYS, STORAGE } from '../../app/data.ts';
import { MODELS, REFILLS_AT } from '../../chat/seed.ts';
import { usePaid } from '../../account/plans.ts';
import { useChats } from '../../chat/store.tsx';
import {
  DAY_FORMAT,
  parseDay,
  sayWhy,
  useRefused,
} from '../../composites/typedDay.ts';
import { Panel } from '../../composites/app/Page.tsx';
import { SettingsShell } from '../../composites/app/SettingsShell.tsx';

const COLORS = {
  ripple: 'info',
  current: 'primary',
  headwater: 'warning',
} as const;
/** Minutes of voice in the window. Free has none. */
const VOICE = { used: 18, cap: { free: 0, plus: 60, pro: 300 } };
const DISK = { used: 1.2, cap: 10 };
const FIRST = new Date(2026, 11, 1);
const LAST = new Date(2026, 11, DAYS.length);

const total = (day: (typeof DAYS)[number]) =>
  day.ripple + day.current + day.headwater;
const dayOf = (date: Date) =>
  date.getFullYear() === 2026 && date.getMonth() === 11
    ? DAYS.find(day => day.day === date.getDate())
    : undefined;

/** One cap in the window: what is used of it, as words and a bar. */
function Meter({
  icon,
  name,
  used,
  cap,
  unit = 'messages',
}: {
  icon: string;
  name: string;
  used: number;
  cap: number;
  unit?: string;
}) {
  const full = used >= cap;
  return (
    <Block>
      <Flex justifyContent="space-between" alignItems="center" gap="3" mb="1">
        <Flex alignItems="center" gap="2">
          <Icon name={icon} textColor="grey" />
          <Span textWeight="medium">{name}</Span>
          {full && (
            <Tag color="warning" isLight isRounded>
              Used up
            </Tag>
          )}
        </Flex>
        <Span textSize="7" textColor="grey">
          <NumberFormatter value={used} /> of <NumberFormatter value={cap} />{' '}
          {unit}
        </Span>
      </Flex>
      <Progress
        size="small"
        color={full ? 'warning' : 'primary'}
        value={Math.min(used, cap)}
        max={cap}
        aria-label={`${name}: ${used} of ${cap} ${unit}`}
      />
    </Block>
  );
}

/**
 * Usage: what is left of each cap in this five-hour window, then the month
 * so far, by day and by model, and how storage has grown. The figures are
 * the demo's own; the window's meters read what the chats have sent.
 */
export function SettingsUsage() {
  const store = useChats();
  const { plan } = usePaid();
  const [picked, setPicked] = useState<Date | null>(LAST);
  const { refused, settle, said, onBlur } = useRefused(
    parseDay,
    [picked],
    date =>
      date < FIRST || date > LAST
        ? `Only December 1 to ${DAYS.length} is here`
        : undefined
  );
  const day = picked ? dayOf(picked) : undefined;
  const month = DAYS.reduce((sum, each) => sum + total(each), 0);
  const byModel = MODELS.map(model => ({
    name: model.name,
    value: DAYS.reduce(
      (sum, each) => sum + each[model.id as keyof typeof COLORS],
      0
    ),
    color: COLORS[model.id as keyof typeof COLORS],
  }));

  return (
    <SettingsShell>
      <Panel
        icon="gauge"
        title="This 5-hour window"
        note={`Every cap refills at ${REFILLS_AT}.`}
      >
        {MODELS.filter(model => store.capOf(model.id) > 0).map(model => (
          <Meter
            key={model.id}
            icon={model.icon}
            name={model.name}
            used={store.used[model.id] ?? 0}
            cap={store.capOf(model.id)}
          />
        ))}
        {VOICE.cap[plan] > 0 && (
          <Meter
            icon="microphone"
            name="Voice"
            used={VOICE.used}
            cap={VOICE.cap[plan]}
            unit="minutes"
          />
        )}
      </Panel>

      <ChartPanel
        icon="chart-column"
        title="Messages a day"
        note="December 2026, up to today."
        figure={<NumberFormatter value={month} />}
        figureLabel="messages this month"
        hasShadow={false}
        className="is-outlined"
      >
        <BarChart
          label="Messages sent on each day of December 2026"
          data={DAYS.map(each => ({
            day: String(each.day),
            sent: total(each),
          }))}
          dataKey="day"
          series={[{ name: 'sent', label: 'Messages', color: 'primary' }]}
          xAxisLabel="Day of December"
          height={220}
        />
        <ChartNote>Figures are made up for the demo.</ChartNote>
      </ChartPanel>

      <Columns>
        <Column size="half">
          <ChartPanel
            icon="chart-pie"
            title="By model"
            note="Share of December's messages."
            hasShadow={false}
            className="is-outlined"
          >
            <PieChart
              label="December's messages, by the model that answered"
              data={byModel}
              isDonut
              centerLabel={month.toLocaleString('en-US')}
              hasLegend
              height={220}
            />
          </ChartPanel>
        </Column>
        <Column size="half">
          <ChartPanel
            icon="hard-drive"
            title="Storage"
            note="Files and images you have attached."
            hasShadow={false}
            className="is-outlined"
          >
            <Flex alignItems="center" gap="4" mb="3">
              <RingProgress
                value={DISK.used}
                max={DISK.cap}
                isMeter
                size="small"
                label={`Storage: ${DISK.used} of ${DISK.cap} GB used`}
              >
                <NumberFormatter
                  value={DISK.used / DISK.cap}
                  format={{ style: 'percent' }}
                />
              </RingProgress>
              <Paragraph mb="0">
                <Span textWeight="semibold">{DISK.used}</Span> of {DISK.cap} GB
              </Paragraph>
            </Flex>
            <AreaChart
              label="Storage in use at the end of each month, in gigabytes"
              data={STORAGE}
              dataKey="month"
              series={[{ name: 'gb', label: 'In use', color: 'info' }]}
              unit=" GB"
              height={130}
            />
          </ChartPanel>
        </Column>
      </Columns>

      <Panel
        icon="calendar-days"
        title="A day at a time"
        note="Pick a day to see what it held. A dot marks a busy one."
      >
        <Columns>
          <Column isNarrow style={{ maxWidth: '100%', overflowX: 'auto' }}>
            <Calendar
              aria-label="December's usage, a day at a time"
              value={picked}
              onChange={(value: Date | null) => {
                setPicked(value);
                settle();
              }}
              defaultMonth={FIRST}
              min={FIRST}
              max={LAST}
              size="small"
              dayTemplate={date => {
                const each = dayOf(date);
                return each && total(each) >= 25 ? (
                  <Icon name="circle" size="small" textSize="7" />
                ) : null;
              }}
              getDayLabel={(date, label) => {
                const each = dayOf(date);
                return each ? `${label}, ${total(each)} messages` : label;
              }}
            />
          </Column>
          <Column>
            <DateInput
              label="Day"
              value={picked}
              onChange={setPicked}
              min={FIRST}
              max={LAST}
              format={DAY_FORMAT}
              locale="en-US"
              parse={parseDay}
              // The calendar beside it is always open, so its own opens only
              // from its button, and leaves the focus to anyone typing.
              openOnFocus={false}
              mobileNative={false}
              iconLeftName=""
              triggerIconName="calendar-day"
              onBlur={onBlur}
              message={refused?.why ?? 'As MM/DD/YYYY'}
              aria-invalid={refused ? true : undefined}
              messageColor={refused ? 'danger' : undefined}
            />
            <StatusRegion items={said} describe={sayWhy} />
            {day ? (
              <>
                <Paragraph textSize="4" textWeight="semibold" mb="2">
                  {total(day)} messages
                </Paragraph>
                {MODELS.map(model => (
                  <Flex
                    key={model.id}
                    justifyContent="space-between"
                    gap="3"
                    py="1"
                  >
                    <Flex alignItems="center" gap="2">
                      <Icon name={model.icon} size="small" textColor="grey" />
                      <Span>{model.name}</Span>
                    </Flex>
                    <Span textWeight="medium">
                      {day[model.id as keyof typeof COLORS]}
                    </Span>
                  </Flex>
                ))}
              </>
            ) : (
              <Paragraph textColor="grey">
                Pick a day from December 1 to {DAYS.length}.
              </Paragraph>
            )}
          </Column>
        </Columns>
      </Panel>
    </SettingsShell>
  );
}
