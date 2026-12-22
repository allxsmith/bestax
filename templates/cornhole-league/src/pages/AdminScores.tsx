import { useState } from 'react';
import {
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Checkbox,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  IconButton,
  Numberinput,
  Paragraph,
  Progress,
  SegmentedControl,
  Select,
  Span,
  Tabs,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { TeamName } from '../blocks/league-kit';
import { SectionBox } from '../blocks/section-box';
import {
  BagDots,
  SIDE_COLOR,
  SIDE_NAME,
  type BagSide,
} from '../composites/Bags';
import { FramePoints, FrameTable } from '../composites/FrameTable';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { bagPoints, scoreFrame, type Frame } from '../data/season';
import { PRACTICE, practiceRun } from '../data/store';

const TEAM = { red: PRACTICE.red, blue: PRACTICE.blue };

const totals = (frames: readonly Frame[]) => {
  const end = frames[frames.length - 1];
  return { red: end?.redTotal ?? 0, blue: end?.blueTotal ?? 0 };
};

const isOver = (frames: readonly Frame[]) => {
  const { red, blue } = totals(frames);
  return (red >= 21 || blue >= 21) && red !== blue;
};

/** Frames with their running score worked out again, after one is added, fixed or taken away. */
const rescore = (frames: Omit<Frame, 'redTotal' | 'blueTotal' | 'n'>[]) => {
  let red = 0;
  let blue = 0;
  return frames.map((frame, k) => {
    if (frame.side === 'red') red += frame.pts;
    if (frame.side === 'blue') blue += frame.pts;
    return { ...frame, n: k + 1, redTotal: red, blueTotal: blue };
  });
};

/** The frames that count: none after the one a side reaches 21 in. */
const untilWon = (frames: Frame[]) => {
  const end = frames.findIndex((_, k) => isOver(frames.slice(0, k + 1)));
  return end < 0 ? frames : frames.slice(0, end + 1);
};

/** A game entered as its final score alone: one line with a winner and no points of its own. */
const isScoreOnly = (frames: readonly Frame[]) =>
  frames.length === 1 && frames[0].side !== null && frames[0].pts === 0;

type Bags = Record<BagSide, { holes: number; boards: number; thrower: string }>;

/** What a game entered as its final score alone shows where its frames would be. */
function ScoreAlone({ frames }: { frames: readonly Frame[] }) {
  const { red, blue } = totals(frames);
  return (
    <Paragraph>
      {TEAM.red.name} {red}, {TEAM.blue.name} {blue}. Nobody tracked its frames.
    </Paragraph>
  );
}

/**
 * The admin's score entry for the first semifinal, as a practice run saved
 * in this browser: a frame's bags on steppers, the frame's result worked out
 * as they change, the frames saved so far, and the game's finish once both
 * captains have checked it.
 */
export function AdminScores() {
  const run = practiceRun.use();
  const current = run.games.length - 1;
  const [shown, setShown] = useState(current);
  const [mode, setMode] = useState<'frames' | 'scores'>('frames');
  const [editing, setEditing] = useState<number | null>(null);
  /** How many frames a fix took off, for having come after the game was won. */
  const [cut, setCut] = useState(0);
  const frames = run.games[current];
  const next = editing ?? frames.length + 1;
  const thrower = (side: BagSide, n: number) =>
    TEAM[side].players[(n - 1) % 2].id;
  const blank = (n: number): Bags => ({
    red: { holes: 0, boards: 0, thrower: thrower('red', n) },
    blue: { holes: 0, boards: 0, thrower: thrower('blue', n) },
  });
  const [bags, setBags] = useState<Bags>(() => blank(next));
  const [finals, setFinals] = useState({ red: 21, blue: 0 });

  const gamesWon = (side: BagSide) =>
    run.games.filter(game => {
      const { red, blue } = totals(game);
      return isOver(game) && (side === 'red' ? red > blue : blue > red);
    }).length;
  const over = isOver(frames);
  const before = totals(frames.slice(0, next - 1));
  const result = scoreFrame(
    bags.red.holes,
    bags.red.boards,
    bags.blue.holes,
    bags.blue.boards
  );
  const after = {
    red: before.red + (result.side === 'red' ? result.pts : 0),
    blue: before.blue + (result.side === 'blue' ? result.pts : 0),
  };

  const save = (games: Frame[][], more: Partial<typeof run> = {}) =>
    practiceRun.set({ ...run, checked: [false, false], ...more, games });
  const replaceCurrent = (list: Frame[]) =>
    save(run.games.map((game, k) => (k === current ? list : game)));

  /** An empty form for a new frame, with no fix under way. */
  const startFrame = (n: number) => {
    setEditing(null);
    setCut(0);
    setBags(blank(n));
  };

  const saveFrame = () => {
    const frame = {
      red: bags.red.thrower,
      blue: bags.blue.thrower,
      redIn: bags.red.holes,
      redOn: bags.red.boards,
      blueIn: bags.blue.holes,
      blueOn: bags.blue.boards,
      ...result,
    };
    const list = frames.map(
      ({ n: _n, redTotal: _r, blueTotal: _b, ...rest }) => rest
    );
    if (editing) list[editing - 1] = frame;
    else list.push(frame);
    const scored = untilWon(rescore(list));
    replaceCurrent(scored);
    startFrame(scored.length + 1);
    setCut(list.length - scored.length);
  };
  const undo = () => {
    replaceCurrent(frames.slice(0, -1));
    startFrame(frames.length);
  };
  const edit = (n: number) => {
    const frame = frames[n - 1];
    setMode('frames');
    setCut(0);
    setEditing(n);
    setBags({
      red: { holes: frame.redIn, boards: frame.redOn, thrower: frame.red },
      blue: { holes: frame.blueIn, boards: frame.blueOn, thrower: frame.blue },
    });
  };
  const finish = () => {
    const done = gamesWon('red') === 2 || gamesWon('blue') === 2;
    if (done) {
      practiceRun.set({ ...run, done: true });
      return;
    }
    save([...run.games, []]);
    setShown(run.games.length);
    startFrame(1);
  };
  const saveScores = () => {
    // A game entered as its score alone is one line, with no bags to show.
    const side = finals.red > finals.blue ? 'red' : 'blue';
    replaceCurrent(
      rescore([
        {
          red: thrower('red', 1),
          blue: thrower('blue', 1),
          redIn: 0,
          redOn: 0,
          blueIn: 0,
          blueOn: 0,
          side: null,
          pts: 0,
        },
      ]).map(frame => ({
        ...frame,
        side,
        redTotal: finals.red,
        blueTotal: finals.blue,
      }))
    );
    startFrame(2);
  };
  const changeScore = () => {
    setFinals(totals(frames));
    setMode('scores');
  };
  const clearScore = () => {
    replaceCurrent([]);
    startFrame(1);
    setMode('frames');
  };
  const scoresOk =
    (finals.red >= 21 || finals.blue >= 21) && finals.red !== finals.blue;

  const leader =
    gamesWon('red') === gamesWon('blue')
      ? `The match is level at ${gamesWon('red')}–${gamesWon('blue')} in games.`
      : gamesWon('red') > gamesWon('blue')
        ? `${TEAM.red.name} lead the match ${gamesWon('red')}–${gamesWon('blue')} in games.`
        : `${TEAM.blue.name} lead the match ${gamesWon('blue')}–${gamesWon('red')} in games.`;
  const now = totals(frames);

  const sidePanel = (side: BagSide) => {
    const mine = bags[side];
    const set = (change: Partial<Bags[BagSide]>) =>
      setBags(all => ({ ...all, [side]: { ...all[side], ...change } }));
    return (
      <Box
        shadow="shadowless"
        mb="0"
        fullHeight
        style={{ border: `1px solid var(--bulma-${SIDE_COLOR[side]})` }}
      >
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="2"
          mb="3"
        >
          <Flex alignItems="center" gap="2">
            <Tag color={SIDE_COLOR[side]}>{SIDE_NAME[side]}</Tag>
            <TeamName team={TEAM[side]} isStrong />
          </Flex>
          <BagDots side={side} holes={mine.holes} boards={mine.boards} />
        </Flex>
        <Select
          label="Thrower"
          isFullwidth
          value={mine.thrower}
          onChange={event => set({ thrower: event.target.value })}
        >
          {TEAM[side].players.map(player => (
            <option key={player.id} value={player.id}>
              {player.name}
            </option>
          ))}
        </Select>
        <Grid isFixed fixedCols={2} gap={3}>
          <Cell>
            <Numberinput
              compact
              label="In the hole"
              value={mine.holes}
              min={0}
              max={4 - mine.boards}
              onChange={value => set({ holes: value })}
              labels={{
                increase: `One more ${SIDE_NAME[side].toLowerCase()} bag in the hole`,
                decrease: `One fewer ${SIDE_NAME[side].toLowerCase()} bag in the hole`,
              }}
            />
          </Cell>
          <Cell>
            <Numberinput
              compact
              label="On the board"
              value={mine.boards}
              min={0}
              max={4 - mine.holes}
              onChange={value => set({ boards: value })}
              labels={{
                increase: `One more ${SIDE_NAME[side].toLowerCase()} bag on the board`,
                decrease: `One fewer ${SIDE_NAME[side].toLowerCase()} bag on the board`,
              }}
            />
          </Cell>
        </Grid>
      </Box>
    );
  };

  return (
    <Page>
      <PageHead
        crumbs={[
          { label: 'Tonight', to: '/schedule' },
          { label: 'Semifinal 1' },
        ]}
        eyebrow="Live · boards 1 & 2"
        icon="tower-broadcast"
        title={`${TEAM.red.name} vs ${TEAM.blue.name}`}
        text={`Game ${current + 1}. Enter each frame as the bags settle. This is a practice run, saved in this browser only.`}
        actions={
          <>
            <SegmentedControl
              color="primary"
              aria-label="How to enter"
              value={mode}
              onChange={value => setMode(value as 'frames' | 'scores')}
            >
              <SegmentedControl.Segment value="frames">
                <Icon name="list-ol" />
                <span>Frame by frame</span>
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="scores">
                <Icon name="flag-checkered" />
                <span>Game scores only</span>
              </SegmentedControl.Segment>
            </SegmentedControl>
            <Button
              onClick={() => {
                practiceRun.reset();
                setShown(1);
                startFrame(practiceRun.get().games[1].length + 1);
              }}
            >
              <Icon name="rotate" />
              <span>Start over</span>
            </Button>
          </>
        }
      />
      <Tabs value={shown} onChange={setShown}>
        <Tabs.List aria-label="Games">
          {[0, 1, 2].map(k => {
            const game = run.games[k];
            const score = game ? totals(game) : null;
            return (
              <Tabs.Tab key={k} index={k} disabled={!game}>
                <Icon
                  name={
                    !game
                      ? 'circle'
                      : isOver(game) && k !== current
                        ? 'circle-check'
                        : 'pen'
                  }
                  variant={game ? undefined : 'regular'}
                  size="small"
                />
                <span>Game {k + 1}</span>
                {score && (
                  <Tag ml="2" isRounded>
                    {score.red}–{score.blue}
                  </Tag>
                )}
              </Tabs.Tab>
            );
          })}
        </Tabs.List>
        <Tabs.Content className="clovermead-panels">
          {[0, 1, 2].map(k => (
            <Tabs.Content.Item key={k} index={k}>
              {k === shown && k !== current && run.games[k] && (
                <SectionBox
                  title={`Game ${k + 1}, as it was entered`}
                  note={
                    isScoreOnly(run.games[k])
                      ? 'Final score'
                      : `${run.games[k].length} frames`
                  }
                  icon="circle-check"
                  flush
                >
                  {isScoreOnly(run.games[k]) ? (
                    <Block px="5" pb="5">
                      <ScoreAlone frames={run.games[k]} />
                    </Block>
                  ) : (
                    <FrameTable
                      label={`Game ${k + 1} frames`}
                      frames={run.games[k]}
                    />
                  )}
                </SectionBox>
              )}
            </Tabs.Content.Item>
          ))}
        </Tabs.Content>
      </Tabs>

      {shown === current && (
        <Columns gap="5">
          <Column>
            {run.done ? (
              <SectionBox title="The match is finished" icon="flag-checkered">
                <Paragraph>
                  {gamesWon('red') > gamesWon('blue')
                    ? TEAM.red.name
                    : TEAM.blue.name}{' '}
                  go through to the final,{' '}
                  {Math.max(gamesWon('red'), gamesWon('blue'))}–
                  {Math.min(gamesWon('red'), gamesWon('blue'))} in games. Start
                  over to run it again.
                </Paragraph>
              </SectionBox>
            ) : mode === 'frames' ? (
              <SectionBox
                title={editing ? `Fixing frame ${editing}` : `Frame ${next}`}
                note={next % 2 === 1 ? 'Board 1 end' : 'Board 2 end'}
                icon="pen"
                mb="5"
              >
                {over && !editing ? (
                  <Paragraph>
                    Game {current + 1} has reached 21.{' '}
                    {isScoreOnly(frames) ? 'Change its score' : 'Fix a frame'}{' '}
                    below, or have both captains check the score and finish the
                    game.
                  </Paragraph>
                ) : (
                  <>
                    <Columns isMultiline mb="0">
                      <Column sizeTablet="half">{sidePanel('red')}</Column>
                      <Column sizeTablet="half">{sidePanel('blue')}</Column>
                    </Columns>
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      flexWrap="wrap"
                      gap="3"
                      mt="4"
                    >
                      <Flex
                        alignItems="center"
                        gap="3"
                        flexWrap="wrap"
                        role="status"
                      >
                        <FramePoints frame={result} />
                        <Span textSize="7">
                          {bagPoints(bags.red.holes, bags.red.boards)} against{' '}
                          {bagPoints(bags.blue.holes, bags.blue.boards)}, so the
                          game goes to {after.red}–{after.blue}
                        </Span>
                      </Flex>
                      <Flex gap="2" flexWrap="wrap">
                        {editing ? (
                          <Button onClick={() => startFrame(frames.length + 1)}>
                            Cancel
                          </Button>
                        ) : (
                          <Button onClick={undo} disabled={frames.length === 0}>
                            <Icon name="rotate-left" />
                            <span>Undo last</span>
                          </Button>
                        )}
                        <Button color="primary" onClick={saveFrame}>
                          <Icon name="check" />
                          <span>Save frame</span>
                        </Button>
                      </Flex>
                    </Flex>
                  </>
                )}
              </SectionBox>
            ) : (
              <SectionBox
                title={`Game ${current + 1}, final score`}
                note="For a game nobody tracked by the frame. It replaces the frames below."
                icon="flag-checkered"
                mb="5"
              >
                <Grid isFixed fixedCols={2} gap={4}>
                  {(['red', 'blue'] as const).map(side => (
                    <Cell key={side}>
                      <Numberinput
                        label={TEAM[side].name}
                        value={finals[side]}
                        min={0}
                        max={40}
                        onChange={value =>
                          setFinals(all => ({ ...all, [side]: value }))
                        }
                      />
                    </Cell>
                  ))}
                </Grid>
                <Flex alignItems="center" gap="3" flexWrap="wrap" mt="4">
                  <Button
                    color="primary"
                    onClick={saveScores}
                    disabled={!scoresOk}
                  >
                    <Icon name="check" />
                    <span>Save the score</span>
                  </Button>
                  <Span textSize="7" textColor="grey">
                    One team needs 21 or more, and a game can't end level.
                  </Span>
                </Flex>
              </SectionBox>
            )}
            {!run.done && (
              <SectionBox
                title="Frames so far"
                note={
                  isScoreOnly(frames)
                    ? 'Entered as a final score'
                    : 'Use the pencil to fix a frame'
                }
                icon="list-ol"
                flush
              >
                {cut > 0 && (
                  <Block px="5" pb="4" mb="0" role="status">
                    <Paragraph>
                      The fix ends the game at frame {frames.length}, so{' '}
                      {cut === 1 ? 'the frame' : `the ${cut} frames`} after it{' '}
                      {cut === 1 ? 'is' : 'are'} gone.
                    </Paragraph>
                  </Block>
                )}
                {isScoreOnly(frames) ? (
                  <Block px="5" pb="5">
                    <ScoreAlone frames={frames} />
                    <Buttons mt="4" mb="0">
                      <Button size="small" onClick={changeScore}>
                        <Icon name="pen" />
                        <span>Change the score</span>
                      </Button>
                      <Button size="small" onClick={clearScore}>
                        <Icon name="list-ol" />
                        <span>Enter its frames instead</span>
                      </Button>
                    </Buttons>
                  </Block>
                ) : frames.length === 0 ? (
                  <Block px="5" pb="5">
                    <Paragraph textColor="grey">
                      No frames yet. Save the first one above.
                    </Paragraph>
                  </Block>
                ) : (
                  <>
                    <FrameTable
                      label={`Game ${current + 1} frames so far`}
                      frames={frames}
                    />
                    <Flex
                      gap="2"
                      flexWrap="wrap"
                      px="5"
                      py="4"
                      alignItems="center"
                    >
                      <Span textSize="7" textColor="grey">
                        Fix frame
                      </Span>
                      {frames.map(frame => (
                        <IconButton
                          key={frame.n}
                          size="small"
                          icon="pen"
                          aria-label={`Fix frame ${frame.n}`}
                          title={`Frame ${frame.n}`}
                          onClick={() => edit(frame.n)}
                        />
                      ))}
                    </Flex>
                  </>
                )}
              </SectionBox>
            )}
          </Column>
          <Column sizeDesktop="4">
            <Box mb="5">
              <Title as="h2" textSize="6" mb="4">
                Game {current + 1}
              </Title>
              {(['red', 'blue'] as const).map(side => (
                <Block key={side} mb="4">
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    gap="3"
                  >
                    <TeamName team={TEAM[side]} isStrong />
                    <Title
                      as="p"
                      textSize="2"
                      mb="0"
                      textColor={SIDE_COLOR[side]}
                      colorShade="on-scheme"
                    >
                      {now[side]}
                    </Title>
                  </Flex>
                  <Progress
                    value={Math.min(now[side], 21)}
                    max={21}
                    size="small"
                    color={SIDE_COLOR[side]}
                    mt="2"
                    aria-label={`${TEAM[side].name}: ${now[side]} of 21`}
                  />
                </Block>
              ))}
              <Paragraph textSize="7" textColor="grey">
                {leader}
              </Paragraph>
            </Box>
            <Box>
              <Title as="h2" textSize="6" mb="3">
                Finish the game
              </Title>
              {(['red', 'blue'] as const).map((side, k) => (
                <Block key={side} mb="2">
                  <Checkbox
                    checked={run.checked[k]}
                    disabled={!over || run.done}
                    onChange={event =>
                      practiceRun.set({
                        ...run,
                        checked: run.checked.map((was, j) =>
                          j === k ? event.target.checked : was
                        ) as [boolean, boolean],
                      })
                    }
                  >
                    {TEAM[side].name}' captain checked the score
                  </Checkbox>
                </Block>
              ))}
              <Button
                color="primary"
                isFullwidth
                mt="3"
                disabled={!over || !run.checked.every(Boolean) || run.done}
                onClick={finish}
              >
                <Icon name="flag-checkered" />
                <span>Finish game {current + 1}</span>
              </Button>
              <Paragraph textSize="7" textColor="grey" mt="2">
                {over
                  ? 'Both captains check the score, then the game is finished.'
                  : 'Opens once a team reaches 21.'}
              </Paragraph>
            </Box>
          </Column>
        </Columns>
      )}
    </Page>
  );
}
