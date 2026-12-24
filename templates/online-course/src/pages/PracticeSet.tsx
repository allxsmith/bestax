import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { ChartPanel } from '../blocks/chart-panel';
import { Crumbs } from '../composites/Crumbs';
import { ArcScale, LessonFigure, SightView } from '../composites/figures';
import { NoonCurve } from '../composites/NoonCurve';
import { Page } from '../composites/Page';
import { StepForm } from '../composites/StepForm';
import { useSay } from '../composites/useSay';
import { getStudent, setDone, solve, useStudent } from '../course';
import { LESSONS, pageOf } from '../lessons';
import { practiceSets, type PracticeSet, type Sight } from '../practice';
import { sightKey, solvedIn } from '../progress';
import { clock } from '../sun';
import { NotFound } from './NotFound';

function View({ sight }: { sight: Sight }) {
  switch (sight.view) {
    case 'arc':
      return <ArcScale setting={sight.setting ?? 0} />;
    case 'clock':
      return <LessonFigure kind="globe" step={1} />;
    case 'stars':
      return <LessonFigure kind="polaris" step={1} />;
    case 'horizon':
      return <SightView />;
  }
}

/** One sight: what's known, and its steps, each showing once the last is right. */
function SightWork({
  set,
  sight,
  n,
  next,
}: {
  set: PracticeSet;
  sight: Sight;
  /** Which sight of the set it is, counted from 1. */
  n: number;
  /** The one to work next, if any are left. */
  next?: number;
}) {
  const [say, said] = useSay();
  const [right, setRight] = useState(0);
  const doneRef = useRef<HTMLDivElement>(null);
  const worked = right === sight.steps.length;
  const round = sight.view === 'horizon';

  useEffect(() => {
    if (!worked) return;
    doneRef.current?.focus();
    solve(sightKey(set, sight), sight.miles);
    // The set's lesson is done with its last sight.
    if (solvedIn(getStudent(), set).length === set.sights.length)
      if (LESSONS.some(({ slug }) => slug === set.slug))
        setDone(set.slug, true);
  }, [worked, set, sight]);

  const lesson = LESSONS.findIndex(({ slug }) => slug === set.slug);
  const after = lesson < 0 ? undefined : LESSONS[lesson + 1];
  return (
    <Columns isDesktop gap="5">
      <Column sizeDesktop="6">
        <Box>
          <Flex
            gap="4"
            alignItems={round ? 'center' : 'stretch'}
            flexDirection={round ? 'row' : 'column'}
            className={round ? 'noon-facts' : undefined}
          >
            <View sight={sight} />
            <Block mb="0" flexGrow="1">
              {sight.facts.length > 0 && (
                <DescriptionList>
                  {sight.facts.map(([label, value]) => (
                    <DescriptionList.Item
                      key={label}
                      label={label}
                      value={value}
                    />
                  ))}
                </DescriptionList>
              )}
              {sight.note && (
                <Paragraph textSize="7" mt="3">
                  {sight.note}
                </Paragraph>
              )}
            </Block>
          </Flex>
        </Box>
        {sight.climb && (
          <ChartPanel
            mb="5"
            title="The sun around noon"
            note={`It climbs, holds still at ${clock(sight.climb.at)}, and starts down.`}
          >
            <NoonCurve climb={sight.climb} />
          </ChartPanel>
        )}
      </Column>
      <Column sizeDesktop="6">
        <Box p="5">
          {said}
          {sight.steps.slice(0, right + 1).map((step, i) => (
            <Block key={step.ask} mb="5">
              <StepForm
                n={sight.steps.length > 1 ? i + 1 : undefined}
                step={step}
                takesFocus={i > 0}
                onRight={() => {
                  setRight(i + 1);
                  say('That’s it.');
                }}
              />
            </Block>
          ))}
          {!worked && right + 1 < sight.steps.length && (
            <Paragraph textSize="7">
              {sight.steps.length - right - 1 === 1
                ? 'One more step after this one.'
                : `${sight.steps.length - right - 1} more steps after this one.`}
            </Paragraph>
          )}
          {worked && (
            <div ref={doneRef} tabIndex={-1}>
              <Box
                shadow="shadowless"
                bgColor="success"
                backgroundColorShade="soft"
              >
                <Title
                  as="h2"
                  textSize="5"
                  textColor="success"
                  colorShade="bold"
                  mb="2"
                >
                  {sight.result}
                </Title>
                <Paragraph mb="4" textColor="success" colorShade="bold">
                  {sight.resultText}
                </Paragraph>
                <Buttons mb="0">
                  {next ? (
                    <Button
                      as={RouterLink}
                      to={`?sight=${next}`}
                      color="primary"
                      className="noon-wrap"
                    >
                      <span>
                        {next > n
                          ? `Next ${set.unit.toLowerCase()}`
                          : `Go back to ${set.unit.toLowerCase()} ${next}`}
                      </span>
                      <Icon name="arrow-right" />
                    </Button>
                  ) : after ? (
                    <Button
                      as={RouterLink}
                      to={pageOf(after)}
                      color="primary"
                      className="noon-wrap"
                    >
                      <span>Next lesson: {after.title}</span>
                    </Button>
                  ) : lesson >= 0 ? (
                    <Button
                      as={RouterLink}
                      to="/certificate"
                      color="primary"
                      className="noon-wrap"
                    >
                      See your certificate
                    </Button>
                  ) : (
                    <Button
                      as={RouterLink}
                      to="/practice"
                      color="primary"
                      className="noon-wrap"
                    >
                      Back to practice
                    </Button>
                  )}
                </Buttons>
              </Box>
            </div>
          )}
        </Box>
      </Column>
    </Columns>
  );
}

/** A practice set, one sight at a time. `?sight=` says which. */
export function PracticeSetPage() {
  const { set: slug } = useParams();
  // Worked out once a visit, so a sight keeps its answers as the page redraws.
  const [sets] = useState(() => practiceSets());
  const set = sets.find(one => one.slug === slug);
  return set ? <Work key={set.slug} set={set} /> : <NotFound />;
}

function Work({ set }: { set: PracticeSet }) {
  const [params] = useSearchParams();
  const student = useStudent();
  const solved = solvedIn(student, set);
  const asked = Number(params.get('sight'));
  // Without one in the address, the first not worked yet when the page opened.
  const [first] = useState(
    () => set.sights.findIndex(sight => !solved.includes(sight)) + 1 || 1
  );
  const n =
    asked >= 1 && asked <= set.sights.length ? Math.floor(asked) : first;
  const sight = set.sights[n - 1];
  const many = set.sights.length > 1;
  // The next one not worked, then any skipped before it. The set's lesson is
  // done once there are none.
  const left = set.sights.flatMap((one, i) =>
    solved.includes(one) || i + 1 === n ? [] : [i + 1]
  );
  return (
    <Page
      above={<Crumbs under="Practice" to="/practice" here={set.title} />}
      title={sight.title}
      text={
        many
          ? `${set.unit} ${n} of ${set.sights.length}. ${set.line}`
          : set.line
      }
      aside={
        many && (
          <Flex as="nav" aria-label={set.count} gap="1" flexWrap="wrap">
            {set.sights.map((one, i) => {
              const done = solved.includes(one);
              const here = i + 1 === n;
              return (
                <Button
                  key={one.id}
                  as={RouterLink}
                  to={`?sight=${i + 1}`}
                  isRounded
                  color={here ? 'primary' : undefined}
                  aria-current={here ? 'step' : undefined}
                  aria-label={`${set.unit} ${i + 1}${done ? ', done' : ''}`}
                >
                  {done ? <Icon name="check" /> : i + 1}
                </Button>
              );
            })}
          </Flex>
        )
      }
    >
      <SightWork
        key={sightKey(set, sight)}
        set={set}
        sight={sight}
        n={n}
        next={left.find(one => one > n) ?? left[0]}
      />
    </Page>
  );
}
