import { useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  Container,
  Paragraph,
  SegmentedControl,
  Select,
  Stat,
  Stats,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { DayHours } from '../composites/DayHours';
import {
  sayIt,
  useKeepOvens,
  usePicked,
  useSaid,
  useTitle,
} from '../composites/hooks';
import { HourGrid } from '../composites/HourGrid';
import { Panel } from '../composites/Panel';
import { StandsOut } from '../composites/StandsOut';
import { Stepper } from '../composites/Stepper';
import {
  CIRCUITS,
  CIRCUIT_IDS,
  dayFromAddress,
  dayToAddress,
  isCircuit,
  longDay,
  shortDay,
  type CircuitId,
} from '../data/building';
import { CIRCUIT_DAYS, hoursOf, stretchesOf, tally } from '../data/figures';
import { measured } from '../data/meter';
import { dollars, percent, tenths, whole } from '../data/write';
import { NotFound } from './NotFound';

const DAYS = Array.from({ length: CIRCUIT_DAYS }, (_, index) => {
  const day = index + 1 - CIRCUIT_DAYS;
  return { value: day, label: day === 0 ? 'Today' : shortDay(day) };
});

function CircuitPage({ id }: { id: CircuitId }) {
  const name = CIRCUITS[id];
  useTitle(name);
  const navigate = useNavigate();
  const keep = useKeepOvens();
  const [params, pick] = usePicked();
  const allRef = useRef<HTMLButtonElement>(null);
  const rows = useMemo(() => hoursOf(id), [id]);
  const stretches = useMemo(() => stretchesOf(rows), [rows]);
  const total = tally(measured(1 - CIRCUIT_DAYS, 0), [id]);
  // It opens on the day that stands out the most.
  const day =
    dayFromAddress(params.get('day'), 1 - CIRCUIT_DAYS) ??
    stretches[0]?.day ??
    0;
  const onlyAbove = params.get('hours') === 'above';
  const openDay = (next: number) => pick({ day: dayToAddress(next) });

  const hours = rows.filter(row => row.day === day);
  const above = hours.filter(row => row.isAbove).length;
  const said = useSaid(
    `${name}, ${longDay(day)}: ${tenths(hours.reduce((sum, row) => sum + row.use, 0))} kWh used, ${above === 1 ? '1 hour' : `${above} hours`} above usual.`
  );

  return (
    <Container className="page-width page-body">
      <div className="circuit-head">
        <div>
          <Paragraph className="is-quiet">
            {shortDay(1 - CIRCUIT_DAYS)} to today, 16:30
          </Paragraph>
          <Title as="h1" textSize="2" mb="0">
            {name}
          </Title>
        </div>
        <Select
          aria-label="Circuit"
          value={id}
          onChange={event =>
            void navigate(keep(`/circuits/${event.target.value}`), {
              preventScrollReset: true,
            })
          }
        >
          {CIRCUIT_IDS.map(circuit => (
            <option key={circuit} value={circuit}>
              {CIRCUITS[circuit]}
            </option>
          ))}
        </Select>
      </div>

      <Stats className="circuit-figures" minCol={7}>
        <Stat label="Used in 14 days" value={`${whole(total.use)} kWh`} />
        <Stat
          label="From roof and battery"
          value={percent(total.sun + total.battery, total.use)}
        />
        <Stat label="Paid for the rest" value={dollars(total.paid)} />
        <Stat
          label="Hours above usual"
          value={String(rows.filter(row => row.isAbove).length)}
        />
      </Stats>

      <div className="sheet-pair is-narrow-last">
        <Panel
          title="Every hour for two weeks"
          lead="The deeper the color, the more power. Press a day to open its hours below."
        >
          <HourGrid rows={rows} day={day} onPick={openDay} />
        </Panel>
        <Panel title="What stands out">
          <StandsOut
            name={name}
            stretches={stretches}
            day={day}
            onPick={openDay}
          />
        </Panel>
      </div>

      <Panel
        title={longDay(day)}
        beside={
          <div className="controls">
            <Stepper
              label="Day"
              before="The day before"
              after="The day after"
              steps={DAYS}
              value={day}
              onChange={openDay}
            />
            <SegmentedControl
              aria-label="Hours"
              color="primary"
              value={onlyAbove ? 'above' : 'all'}
              onChange={value =>
                pick({ hours: value === 'above' ? 'above' : null })
              }
            >
              <SegmentedControl.Segment value="all" ref={allRef}>
                All hours
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="above">
                Above usual
              </SegmentedControl.Segment>
            </SegmentedControl>
          </div>
        }
      >
        <DayHours
          name={name}
          day={day}
          rows={hours}
          onlyAbove={onlyAbove}
          onShowAll={() => {
            pick({ hours: null });
            // The button goes with the empty state, so the keyboard moves on
            // to the choice it made.
            allRef.current?.focus();
          }}
        />
      </Panel>
      <StatusRegion items={said} describe={sayIt} />
    </Container>
  );
}

export function Circuit() {
  const { id } = useParams();
  return isCircuit(id) ? <CircuitPage id={id} /> : <NotFound />;
}
