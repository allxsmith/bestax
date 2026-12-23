import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Button,
  Column,
  Columns,
  EmptyState,
  Icon,
  Paragraph,
  SegmentedControl,
  Span,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { SectionBox } from '../blocks/section-box';
import { TODAY, type Task } from '../data/seed';
import { addDays, mondayOf, say } from '../dates';
import { AddTask } from '../composites/AddForms';
import { PageHeader } from '../composites/PageHeader';
import { TaskGroupHeading, TaskList } from '../composites/TaskList';
import { useCrm } from '../composites/useCrm';

const TOMORROW = addDays(TODAY, 1);
const MONDAY = mondayOf(TODAY);
/** This week's Sunday. */
const WEEK_ENDS = addDays(MONDAY, 6);

const GROUPS: { title: string; late?: boolean; has: (t: Task) => boolean }[] = [
  { title: 'Overdue', late: true, has: t => t.due < TODAY },
  { title: 'Today', has: t => t.due === TODAY },
  { title: 'Tomorrow', has: t => t.due === TOMORROW },
  {
    title: 'Later this week',
    has: t => t.due > TOMORROW && t.due <= WEEK_ENDS,
  },
  { title: 'After that', has: t => t.due > WEEK_ENDS },
];

export function Tasks() {
  const { tasks: every } = useCrm();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useState(false);
  const team = params.get('who') === 'team';
  const tasks = every.filter(t => team || t.owner === 'me');
  const left = tasks.filter(t => !t.done && t.due <= TODAY).length;
  const week = [0, 1, 2, 3, 4].map(after => {
    const day = addDays(MONDAY, after);
    const due = every.filter(t => t.due === day);
    return {
      day: say(day, { weekday: 'short' }),
      mine: due.filter(t => t.owner === 'me').length,
      team: due.filter(t => t.owner !== 'me').length,
    };
  });
  return (
    <>
      <PageHeader
        title="Tasks"
        description={`What ${team ? 'the team owes' : 'you owe'} clients, by when. ${left ? `${left} due today or earlier.` : 'Nothing due today.'}`}
        actions={
          <>
            <SegmentedControl
              aria-label="Whose tasks"
              value={team ? 'team' : 'mine'}
              onChange={value =>
                setParams(value === 'team' ? { who: 'team' } : {}, {
                  replace: true,
                  preventScrollReset: true,
                })
              }
              mb="0"
            >
              <SegmentedControl.Segment value="mine">
                Mine
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="team">
                Team
              </SegmentedControl.Segment>
            </SegmentedControl>
            <Button color="primary" onClick={() => setAdding(true)}>
              <Icon name="plus" />
              <Span>Add a task</Span>
            </Button>
          </>
        }
      />
      <Columns isDesktop>
        <Column sizeDesktop="two-thirds">
          <SectionBox
            icon="list-check"
            title={team ? 'The team’s tasks' : 'Your tasks'}
            flush
          >
            {GROUPS.map(({ title, late, has }) => {
              const held = tasks.filter(has);
              if (!held.length) return null;
              return (
                <section key={title} aria-label={title}>
                  <TaskGroupHeading
                    title={title}
                    count={held.filter(t => !t.done).length}
                    late={late}
                  />
                  <TaskList tasks={held} label={title} withOwner={team} />
                </section>
              );
            })}
            {!tasks.length && (
              <EmptyState
                icon={<Icon name="square-check" />}
                title="Nothing to do"
                titleAs="h3"
                description="Add a task, and it shows here by the day it’s due."
              />
            )}
          </SectionBox>
        </Column>
        <Column>
          <ChartPanel
            icon="chart-simple"
            title="This week"
            note="Tasks due each day, yours and the team’s"
          >
            <BarChart
              label="Tasks due each day this week"
              type="stacked"
              data={week}
              dataKey="day"
              series={[
                { name: 'mine', label: 'Yours', color: 'link' },
                { name: 'team', label: 'The team’s', color: 'info' },
              ]}
              hasLegend
              height={240}
            />
            <Paragraph textSize="7" mt="3">
              Finished tasks count too, so the week keeps its shape.
            </Paragraph>
          </ChartPanel>
        </Column>
      </Columns>
      <AddTask open={adding} onClose={() => setAdding(false)} />
    </>
  );
}
