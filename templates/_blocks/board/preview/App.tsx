import { useState } from 'react';
import {
  Block,
  Button,
  Container,
  Dropdown,
  Flex,
  Icon,
  Paragraph,
  Section,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from './blocks/pale-tones';
import { Board, type BoardTone } from './blocks/board';

interface Job {
  id: string;
  work: string;
  owner: string;
  price: number;
  due: string;
  late?: boolean;
}

const BENCHES: { id: string; title: string; tone?: BoardTone }[] = [
  { id: 'in', title: 'Checked in' },
  { id: 'on the stand', title: 'On the stand', tone: 'link' },
  { id: 'parts', title: 'Waiting on parts', tone: 'warning' },
  { id: 'ready', title: 'Ready', tone: 'success' },
];

const JOBS: Record<string, Job[]> = {
  in: [
    {
      id: 'j1',
      work: 'Tune-up and new brake pads',
      owner: 'Wendell Oduya',
      price: 85,
      due: 'Thu, Dec 17',
    },
    {
      id: 'j2',
      work: 'True both wheels',
      owner: 'Marisol Trent',
      price: 60,
      due: 'Fri, Dec 18',
    },
    {
      id: 'j3',
      work: 'Fit a rack and fenders',
      owner: 'Ivo Lindqvist',
      price: 45,
      due: 'Mon, Dec 21',
    },
  ],
  'on the stand': [
    {
      id: 'j4',
      work: 'Replace the drivetrain',
      owner: 'Priya Castellane',
      price: 240,
      due: 'Today, 4:30 PM',
      late: true,
    },
  ],
  parts: [
    {
      id: 'j5',
      work: 'Bleed the front brake',
      owner: 'Tobin Marsh',
      price: 70,
      due: 'Parts on Friday',
    },
  ],
  ready: [],
};

/** Every bench without the job. */
const without = (
  jobs: Record<string, Job[]>,
  job: Job
): Record<string, Job[]> =>
  Object.fromEntries(
    Object.entries(jobs).map(([bench, list]) => [
      bench,
      list.filter(one => one.id !== job.id),
    ])
  );

function JobCard({ job }: { job: Job }) {
  return (
    <>
      <Paragraph textSize="7" mb="1">
        {job.owner}
      </Paragraph>
      <Paragraph textWeight="semibold" mb="2">
        {job.work}
      </Paragraph>
      <Flex
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap="2"
      >
        <Span textWeight="semibold">${job.price}</Span>
        {job.late ? (
          <Tag backgroundColor="danger" backgroundColorShade="soft">
            <Span textColor="danger" colorShade="bold">
              {job.due}
            </Span>
          </Tag>
        ) : (
          <Span textSize="7">{job.due}</Span>
        )}
      </Flex>
    </>
  );
}

export default function App() {
  const [jobs, setJobs] = useState(JOBS);
  const [all, setAll] = useState(false);
  const [refused, setRefused] = useState('');
  const columns = BENCHES.map(bench => {
    const items = jobs[bench.id];
    const folded = bench.id === 'in' && !all && items.length > 2;
    return {
      ...bench,
      items: folded ? items.slice(0, 2) : items,
      count: items.length,
      figure: `$${items.reduce((sum, job) => sum + job.price, 0)}`,
      note: bench.id === 'ready' ? 'Call when it’s done' : undefined,
      empty: 'Nothing to pick up yet',
      footer: folded ? (
        <Button isFullwidth size="small" onClick={() => setAll(true)}>
          Show {items.length - 2} more
        </Button>
      ) : undefined,
    };
  });
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="4">
          Repairs at the bike shop
        </Title>
        <Block mb="6">
          <Board
            label="Repairs by bench"
            columns={columns}
            getId={job => job.id}
            getName={job => job.work}
            renderCard={job => <JobCard job={job} />}
            onMove={(job, to) => {
              const put = (bench: string) =>
                setJobs(now => {
                  const rest = without(now, job);
                  return { ...rest, [bench]: [...rest[bench], job] };
                });
              setRefused('');
              if (to === 'in')
                // Checking in waits on the shop's computer.
                return new Promise<void>(saved => {
                  setTimeout(() => {
                    put(to);
                    saved();
                  }, 200);
                });
              put(to);
              if (to !== 'ready' || !jobs.parts.includes(job)) return;
              // The card moves at once, and goes back when the shop says no.
              return new Promise(answer => {
                setTimeout(() => {
                  put('parts');
                  setRefused(`“${job.work}” is still waiting on its parts.`);
                  answer(false);
                }, 400);
              });
            }}
            renderActions={job => (
              <Dropdown.Item
                as="button"
                type="button"
                onClick={() => setJobs(now => without(now, job))}
              >
                <Icon name="trash-can" /> Cancel the job
              </Dropdown.Item>
            )}
          />
          {refused && (
            <PaleNotice color="warning" mt="4">
              {refused}
            </PaleNotice>
          )}
        </Block>
        <Title as="h2" textSize="4">
          The weekend’s rides
        </Title>
        <Board
          label="Rides by day"
          level={3}
          minColumnWidth="13rem"
          defaultPhoneColumn="sunday"
          columns={[
            {
              id: 'saturday',
              title: 'Saturday',
              tone: 'info',
              items: [{ id: 'r1', name: 'Canal path, slow' }],
            },
            {
              id: 'sunday',
              title: 'Sunday',
              tone: 'primary',
              items: [
                { id: 'r2', name: 'Gravel loop' },
                { id: 'r3', name: 'Hill repeats' },
              ],
            },
          ]}
          getId={ride => ride.id}
          getName={ride => ride.name}
          renderCard={ride => (
            <Paragraph textWeight="semibold">{ride.name}</Paragraph>
          )}
        />
      </Container>
    </Section>
  );
}
