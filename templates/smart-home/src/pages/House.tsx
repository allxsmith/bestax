import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Container,
  Flex,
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
import { DayStrip } from '../composites/DayStrip';
import { useTitle } from '../composites/Page';
import { Moods } from '../composites/Moods';
import { Stage, stageLabel } from '../composites/Stage';
import { closeGarage } from '../data/alerts';
import { useDegrees } from '../data/settings';
import {
  clock,
  headline,
  heatOf,
  isOpen,
  lampLine,
  levelOf,
  temperatureOf,
  useHome,
  weekday,
} from '../home';
import { start, widgets } from '../widgets';

const BOARD = 'Casey’s board';

function Hero({ hour }: { hour: number | null }) {
  const { houseAt, home, now, run } = useHome();
  const degrees = useDegrees();
  const shown = hour === null ? home : houseAt(hour);
  const heat = heatOf(shown);
  const isNow = shown === home;
  return (
    <section className="hero-house" aria-label="The house">
      <Stage
        home={shown}
        view="land"
        hasLabels
        label={stageLabel(shown)}
        className="is-land"
      />
      <Stage
        home={shown}
        view="tall"
        hasLabels
        label={stageLabel(shown)}
        className="is-tall"
      />
      <Container className="hero-over">
        <div className="hero-words">
          <p className="hero-time">
            {shown.at > now ? 'Tonight' : weekday(now)}, {clock(shown.at)}
          </p>
          <h1 className="hero-line">
            {headline(shown).map(line => (
              <span key={line}>{line} </span>
            ))}
          </h1>
          <p>
            {lampLine(shown)}
            {heat !== undefined && `, heat set to ${degrees(heat)}`}
          </p>
          {isNow && isOpen(home, 'garage') && (
            <Button
              className="lamp-button"
              displayTouch="none"
              onClick={() => void run(closeGarage.changes, closeGarage.reason)}
            >
              Close the garage
            </Button>
          )}
        </div>
        <Moods className="is-over" />
      </Container>
    </section>
  );
}

/** The rooms in a row, where the drawing is too small to press. */
function RoomChips({ hour }: { hour: number | null }) {
  const { houseAt, home } = useHome();
  const degrees = useDegrees();
  const shown = hour === null ? home : houseAt(hour);
  return (
    <nav className="chips" aria-label="Rooms">
      {shown.rooms
        .filter(room => room.id !== 'porch')
        .map(room => {
          const warmth = temperatureOf(shown, room.id);
          const isLit = levelOf(shown, room.id) > 0;
          return (
            <Link
              key={room.id}
              to={`/rooms/${room.id}`}
              className={`chip${isLit ? ' is-lit' : ''}`}
            >
              {room.name}
              {warmth !== undefined && <span>{degrees(warmth)}</span>}
              {isLit && <span className="is-sr-only">, lamps on</span>}
            </Link>
          );
        })}
    </nav>
  );
}

export function House() {
  useTitle('');
  const [hour, setHour] = useState<number | null>(null);
  const board = useWidgetBoard({ widgets, start, saveAs: 'candlewren-board' });
  return (
    <>
      {!board.isArranging && (
        <>
          <Hero hour={hour} />
          <Container className="under-house">
            <RoomChips hour={hour} />
            <Moods className="is-under" />
            <DayStrip hour={hour} onHour={setHour} />
          </Container>
        </>
      )}
      {board.isArranging && <ArrangeBar board={board} name={BOARD} />}
      <Container className="board-wrap">
        {!board.isArranging && (
          <Flex
            justifyContent="space-between"
            alignItems="center"
            gap="2"
            mb="4"
          >
            <Title as="h2" size="4" mb="0">
              {BOARD}
            </Title>
            <ArrangeButton board={board} />
          </Flex>
        )}
        {board.isArranging && (
          <Title as="h1" className="is-sr-only">
            {BOARD}
          </Title>
        )}
        <Columns isDesktop>
          <Column>
            <WidgetBoard board={board} label={BOARD} headingLevel={3} />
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
