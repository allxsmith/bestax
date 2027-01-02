import { useRef } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ArrangeBar,
  ArrangeButton,
  useWidgetBoard,
  WidgetBoard,
  WidgetPicker,
  WidgetPickerButton,
} from '../blocks/widget-board';
import { PENS } from '../composites/Key';
import { useHandOn, useIsPhone } from '../composites/hooks';
import { useTitle } from '../composites/Page';
import { Stepper } from '../composites/Stepper';
import { DayRoll } from '../composites/DayRoll';
import { useHouse } from '../data/house';
import { useRoom, type Length } from '../data/room';
import { shortDay, useWords } from '../data/words';
import { AUTO, AutoNote } from '../features/Auto';
import type { Fan, House, Room, System } from '../stat';
import { comingUp } from '../stat/plan';
import { addDays, atMinutes, DAY, midnightOf } from '../stat/time';
import { start, widgets } from '../widgets';

const BOARD = 'your cards';

const SYSTEMS: readonly { value: System; label: string }[] = [
  { value: 'heat', label: 'Heat' },
  { value: 'cool', label: 'Cool' },
  AUTO,
  { value: 'off', label: 'Off' },
];

function doingIn({ doing, controls }: House) {
  if (doing === 'heat') return 'Heat on';
  if (doing === 'cool') return 'Cooling on';
  if (controls.system === 'off') return 'Off';
  if (controls.system === 'cool') return 'Cooling resting';
  return controls.system === 'heat' ? 'Heat resting' : 'Resting';
}

/** A question and its few answers, side by side. */
function Pick({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onPick: (value: string) => void;
}) {
  return (
    <div className="pick">
      <p className="pick-label" aria-hidden="true">
        {label}
      </p>
      <SegmentedControl
        aria-label={label}
        className="is-full"
        value={value}
        onChange={onPick}
        mb="0"
      >
        {options.map(one => (
          <SegmentedControl.Segment key={one.value} value={one.value}>
            {one.label}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
    </div>
  );
}

function Coming({ room }: { room: Room }) {
  const { house, now } = useHouse();
  const { clock, degrees } = useWords();
  const turns = comingUp(house, 3, room.offset);
  return (
    <div className="coming">
      <h2 className="pick-label">Coming up</h2>
      {turns.length ? (
        <ul role="list">
          {turns.map(({ at, name, target }) => (
            <li key={at.getTime()}>
              <span className="figure">
                {at.getTime() - now.getTime() < DAY ? clock(at) : shortDay(at)}
              </span>
              <span>{name}</span>
              <strong className="figure">{degrees(target)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className="quiet">The schedule holds one target all week.</p>
      )}
    </div>
  );
}

/** The thermostat itself: what it reads, what it's set to, and for how long. */
function Panel({ room }: { room: Room }) {
  const { house, send } = useHouse();
  const { degrees, hour } = useWords();
  const { controls, doing } = house;
  const { target, isHeld, length, release, set, state, until } = useRoom(room);
  const stepperRef = useRef<HTMLDivElement>(null);
  const handOn = useHandOn();
  const isOff = controls.system === 'off';
  const control = (next: Partial<typeof controls>) =>
    void send({ controls: next });
  return (
    <Box className="thermo">
      <Flex justifyContent="space-between" alignItems="center" gap="2">
        <Title as="h1" textSize="5" mb="0">
          {room.name}
        </Title>
        <p className="doing" role="status">
          <span className={`doing-dot${doing ? ` is-${doing}` : ''}`} />
          {doingIn(house)}
        </p>
      </Flex>
      <p className="reading figure">
        {degrees(room.temperature).slice(0, -1)}
        <span>°</span>
      </p>
      <div className="pick">
        <p className="pick-label" aria-hidden="true">
          Target
        </p>
        <Flex alignItems="center" gap="3" flexWrap="wrap">
          <Stepper
            ref={stepperRef}
            label="Target"
            value={target}
            low={controls.low}
            high={controls.high}
            isBig
            onChange={next => set(next)}
          />
          {isHeld && (
            <Button
              onClick={() => handOn(release, () => stepperRef.current)}
              title={state}
            >
              End hold
            </Button>
          )}
        </Flex>
        {controls.system === AUTO.value && (
          <AutoNote target={target} gap={controls.gap} />
        )}
        {isOff && (
          <p className="quiet target-note">
            Off. It still heats a room that falls to {degrees(controls.low)}.
          </p>
        )}
      </div>
      <Pick
        label="Keep it there"
        value={length}
        options={[
          {
            value: 'next',
            label: until.replace(/^\w/, one => one.toUpperCase()),
          },
          {
            value: 'hours',
            label:
              length === 'hours' && room.hold?.until
                ? `Until ${hour(room.hold.until)}`
                : '2 hours',
          },
          { value: 'hold', label: 'Hold' },
        ]}
        onPick={value => set(target, value as Length)}
      />
      <div className="thermo-part">
        <Pick
          label="System"
          value={controls.system}
          options={SYSTEMS}
          onPick={value => control({ system: value as System })}
        />
        <Pick
          label="Fan"
          value={controls.fan}
          options={[
            {
              value: 'with',
              label: controls.system === 'cool' ? 'With cooling' : 'With heat',
            },
            { value: 'always', label: 'Always on' },
            { value: 'some', label: '20 min an hour' },
          ]}
          onPick={value => control({ fan: value as Fan })}
        />
      </div>
      <Coming room={room} />
    </Box>
  );
}

function RoomRow({ room }: { room: Room }) {
  const { house } = useHouse();
  const { degrees } = useWords();
  const { target, isHeld, release, set, state, brief } = useRoom(room);
  const stepperRef = useRef<HTMLDivElement>(null);
  const handOn = useHandOn();
  const isPhone = useIsPhone();
  return (
    <li className="room">
      <span className="room-reading figure">{degrees(room.temperature)}</span>
      <span className="row-words">
        <strong>{room.name}</strong>
        <span className="quiet">{isPhone ? brief : state}</span>
      </span>
      {isHeld && (
        <Button
          className="room-end"
          aria-label={`End hold: ${room.name}`}
          onClick={() => handOn(release, () => stepperRef.current)}
        >
          End hold
        </Button>
      )}
      <Stepper
        ref={stepperRef}
        label={`${room.name}’s target`}
        value={target}
        low={house.controls.low}
        high={house.controls.high}
        onChange={next => set(next, room.hold ? undefined : 'next')}
      />
    </li>
  );
}

function Today({ room }: { room: Room }) {
  const { now } = useHouse();
  const isPhone = useIsPhone();
  const midnight = midnightOf(now);
  // A phone has room for the two thirds of the day that matter now.
  const from =
    isPhone && now.getHours() >= 12 ? atMinutes(now, 8 * 60) : midnight;
  const to = addDays(midnight, 1);
  return (
    <section aria-labelledby="today">
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap="2"
        mb="3"
      >
        <Title as="h2" textSize="5" mb="0" id="today">
          Today on the roll
        </Title>
        {PENS}
      </Flex>
      <DayRoll room={room} from={from} to={to} height={isPhone ? 300 : 340} />
      <Link to="/roll" className="more">
        See the whole week
        <Icon name="arrow-right" size="small" />
      </Link>
    </section>
  );
}

export function Now() {
  useTitle('');
  const { house } = useHouse();
  const board = useWidgetBoard({ widgets, start, saveAs: 'thawmark-board' });
  const [main] = house.rooms;
  return (
    <>
      {board.isArranging && <ArrangeBar board={board} name={BOARD} />}
      <Container className="now">
        {!board.isArranging && (
          <div className="now-top">
            <Panel room={main} />
            <div className="now-side">
              <Today room={main} />
              <Box className="rooms">
                <ul role="list" aria-label="Rooms">
                  {house.rooms.map(room => (
                    <RoomRow key={room.id} room={room} />
                  ))}
                </ul>
              </Box>
            </div>
          </div>
        )}
        {board.isArranging ? (
          <Title as="h1" className="is-sr-only">
            Your cards
          </Title>
        ) : (
          <Flex
            justifyContent="space-between"
            alignItems="center"
            gap="2"
            mb="3"
          >
            <Title as="h2" textSize="5" mb="0">
              Your cards
            </Title>
            <ArrangeButton board={board} />
          </Flex>
        )}
        <Columns isDesktop>
          <Column>
            <WidgetBoard board={board} label="Your cards" headingLevel={3} />
            {board.isArranging && (
              <Block mt="4" displayDesktop="none">
                <WidgetPickerButton board={board} />
              </Block>
            )}
          </Column>
          {board.isArranging && (
            <Column isNarrow displayTouch="none" className="picker-side">
              <WidgetPicker board={board} />
            </Column>
          )}
        </Columns>
      </Container>
    </>
  );
}
