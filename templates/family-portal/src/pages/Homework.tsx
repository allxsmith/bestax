import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Block,
  Flex,
  Icon,
  Paragraph,
  Progress,
  SegmentedControl,
  Select,
  Span,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { Board } from '../blocks/board';
import { DataTablePanel } from '../blocks/data-table-panel';
import {
  KIDS,
  SUBJECT,
  TODAY,
  WORK_STATES,
  type Subject,
  type Tone,
  type Work,
  type WorkState,
} from '../data/seed';
import { daysBetween, dueDay, shortDay } from '../dates';
import { PageHeader } from '../composites/PageHeader';
import {
  ChildSwitch,
  MarkTag,
  SoftTag,
  SubjectTile,
} from '../composites/Parts';
import { useKid, usePortal } from '../composites/usePortal';
import { useNarrow } from '../composites/useNarrow';

const STATE: Record<
  WorkState,
  { tone: Tone; note: (teacher: string) => string }
> = {
  'To do': { tone: 'warning', note: () => 'Not started yet' },
  Doing: { tone: 'link', note: () => 'Started, not handed in' },
  'Handed in': { tone: 'info', note: teacher => `With ${teacher}` },
  Returned: { tone: 'success', note: () => 'Marked this month' },
};

/** "Due tomorrow", "Handed in Dec 14". */
function when(w: Work) {
  if (w.on) return `${w.state} ${shortDay(w.on)}`;
  const day = dueDay(w.due);
  return `Due ${/^(Today|Tomorrow)$/.test(day) ? day.toLowerCase() : day}`;
}

function WorkCard({ work: w }: { work: Work }) {
  const soon = !w.on && daysBetween(TODAY, w.due) <= 1;
  const read = w.reading?.days.reduce((a, b) => a + b, 0) ?? 0;
  const steps = w.steps?.filter(s => s.done).length ?? 0;
  return (
    <>
      <Flex alignItems="flex-start" gap="2" mb="2">
        <SubjectTile subject={w.subject} icon={w.icon} size={28} />
        <Block mb="0" className="shrinks">
          <Paragraph textSize="7">{w.subject}</Paragraph>
          <Link to={`/app/homework/${w.id}`}>{w.title}</Link>
        </Block>
      </Flex>
      {w.reading && (
        <Block mb="2">
          <Paragraph textSize="7" mb="1">
            {read} of {w.reading.goal} minutes
          </Paragraph>
          <Progress
            value={read}
            max={w.reading.goal}
            size="small"
            color="success"
            mb="0"
            aria-label={`Minutes read for ${w.title}`}
          />
        </Block>
      )}
      {w.steps && (
        <Block mb="2">
          <Paragraph textSize="7" mb="1">
            {steps} of {w.steps.length} steps done
          </Paragraph>
          <Progress
            value={steps}
            max={w.steps.length}
            size="small"
            color="link"
            mb="0"
            aria-label={`Steps done on ${w.title}`}
          />
        </Block>
      )}
      {w.mark && (
        <Block mb="2">
          <MarkTag mark={w.mark} />
          <Paragraph textSize="7" mt="1">
            “{w.note}”
          </Paragraph>
        </Block>
      )}
      <Span
        textSize="7"
        textWeight={soon ? 'semibold' : undefined}
        textColor={soon ? 'warning' : undefined}
        colorShade={soon ? 'bold' : undefined}
      >
        <Icon name={w.on ? 'circle-check' : 'calendar'} size="small" />{' '}
        {when(w)}
        {w.note && !w.mark && `. ${w.note}`}
      </Span>
    </>
  );
}

function WorkTable({ work }: { work: Work[] }) {
  const narrow = useNarrow();
  const columns = useMemo<DataTableColumn<Work>[]>(() => {
    const all: (DataTableColumn<Work> & { wide?: boolean })[] = [
      {
        id: 'title',
        header: 'Homework',
        sortable: true,
        isRowHeader: true,
        // What the search reads, which is all the cell shows.
        format: (title, w) =>
          [title, w.subject, ...(narrow ? [when(w)] : [])]
            .map(String)
            .join(', '),
        cell: w => (
          <>
            <Link to={`/app/homework/${w.id}`}>{w.title}</Link>
            <Paragraph textSize="7" textWeight="normal">
              {narrow ? `${w.subject}. ${when(w)}` : w.subject}
            </Paragraph>
          </>
        ),
      },
      {
        id: 'due',
        header: 'When',
        sortable: true,
        wide: true,
        accessor: w => w.on ?? w.due,
        format: (_, w) => when(w),
      },
      {
        id: 'state',
        header: 'Where it is',
        cell: w => <SoftTag tone={STATE[w.state].tone}>{w.state}</SoftTag>,
      },
      {
        id: 'mark',
        header: 'Mark',
        wide: true,
        cell: w => <MarkTag mark={w.mark} />,
      },
    ];
    return all.filter(column => !(narrow && column.wide));
  }, [narrow]);
  const table = useDataTable({ columns, data: work });
  return (
    <DataTablePanel
      table={table}
      label="Homework"
      noun="pieces of homework"
      searchLabel="Search homework"
      noResults="No homework matches. Try a shorter search."
    />
  );
}

export function Homework() {
  const { work } = usePortal();
  const [kid, setKid] = useKid();
  const [params, setParams] = useSearchParams();
  const [subject, setSubject] = useState('');
  const list = params.get('view') === 'list';
  const child = KIDS[kid];
  const shown = work.filter(
    w => w.kid === kid && (!subject || w.subject === subject)
  );
  return (
    <>
      <PageHeader
        title="Homework"
        description={`What ${child.name} has to do, what’s started, and what came back marked.`}
        actions={<ChildSwitch kid={kid} onChange={setKid} />}
      />
      <Flex flexWrap="wrap" alignItems="center" gap="1" mb="5">
        <SegmentedControl
          aria-label="Show the homework as"
          mb="0"
          value={list ? 'list' : 'board'}
          onChange={value =>
            setParams(
              now => {
                if (value === 'list') now.set('view', 'list');
                else now.delete('view');
                return now;
              },
              { replace: true }
            )
          }
        >
          <SegmentedControl.Segment value="board">
            Board
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="list">List</SegmentedControl.Segment>
        </SegmentedControl>
        <Select
          aria-label="Subject"
          value={subject}
          onChange={event => setSubject(event.target.value)}
        >
          <option value="">All subjects</option>
          {(Object.keys(SUBJECT) as Subject[]).map(name => (
            <option key={name}>{name}</option>
          ))}
        </Select>
      </Flex>
      {list ? (
        <WorkTable work={shown} />
      ) : (
        <Board
          label={`${child.name}’s homework`}
          defaultPhoneColumn="To do"
          minColumnWidth="13.25rem"
          columns={WORK_STATES.map(state => ({
            id: state,
            title: state,
            tone: STATE[state].tone,
            note: STATE[state].note(child.teacher),
            items: shown.filter(w => w.state === state),
            empty: 'Nothing here',
          }))}
          getId={w => w.id}
          getName={w => w.title}
          renderCard={w => <WorkCard work={w} />}
        />
      )}
    </>
  );
}
