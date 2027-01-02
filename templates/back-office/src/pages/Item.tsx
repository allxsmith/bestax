import { Link, useParams } from 'react-router';
import { LineChart } from '@allxsmith/bestax-charts';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { Bristles, Picture } from '../composites/art';
import { Gone } from '../composites/Gone';
import { Card, Facts, Sky, Story } from '../composites/Page';
import { useIsDesktop, useTitle } from '../hooks';
import type { Thing } from '../office';
import {
  askAt,
  daysLeft,
  isLow,
  isOverdue,
  thingOf,
  waitFor,
} from '../reading';
import { useWork } from '../work';
import {
  capital,
  dayThe,
  listed,
  many,
  manyWords,
  money,
  monthDay,
} from '../write';

const unitOf = ({ unit }: Thing) => (unit ? ` ${unit}` : '');

function Level({ thing }: { thing: Thing }) {
  const isDesktop = useIsDesktop();
  const most = Math.max(askAt(thing), ...thing.levels.map(({ on }) => on));
  // Three steps of a round number that reach over the highest level.
  const size = 10 ** Math.floor(Math.log10(most / 3));
  const step = [1, 2, 2.5, 5, 10]
    .map(by => by * size)
    .find(by => by * 3 > most)!;
  return (
    <Card
      title="How many were on the shelf"
      note={`At the start of each week. About ${thing.weekly}${unitOf(thing)} go out a week.`}
    >
      <LineChart
        label={`${thing.name}, how many were there each Monday`}
        data={thing.levels.map(({ day, on }) => ({ day: monthDay(day), on }))}
        dataKey="day"
        series={[{ name: 'on', label: 'On hand', color: 'var(--bulma-text)' }]}
        curveType="stepAfter"
        strokeWidth={2.5}
        hasDots
        height={270}
        gridProps={{ strokeDasharray: '0' }}
        lineProps={{
          dot: { r: 4, fill: 'var(--bulma-text)', strokeWidth: 0 },
          label: {
            position: 'top',
            offset: 9,
            dx: 17,
            fill: 'var(--bulma-text)',
            fontSize: 14,
            fontWeight: 640,
          },
        }}
        referenceLines={[
          {
            y: askAt(thing),
            label: 'Ask for more',
            color: 'var(--pegline-blue)',
          },
        ]}
        xAxisProps={{
          interval: isDesktop ? 0 : 1,
          tickMargin: 10,
        }}
        yAxisProps={{
          domain: [0, step * 3],
          ticks: [0, step, step * 2, step * 3],
          width: 44,
        }}
        chartProps={{ margin: { top: 22, right: 36 } }}
      />
    </Card>
  );
}

export function Item() {
  const { office } = useWork();
  const { id = '' } = useParams();
  const thing = thingOf(office, id);
  useTitle(thing?.name ?? 'Nothing here');
  if (!thing)
    return (
      <Gone
        title="There’s nothing like that on the shelves"
        words="It may have another name."
        back={{ to: '/stock', name: 'See all stock' }}
      />
    );
  const left = daysLeft(thing);
  const wait = waitFor(office, thing);
  const short = wait - left;
  const supplier = office.suppliers.find(each => each.id === thing.supplier);
  const needs = thing.needs?.map(need => thingOf(office, need.id)!.name);
  const facts: [string, string][] = [
    ['Made by', supplier?.name ?? 'Us, in the workshop'],
    ...(needs
      ? [
          ['Needs', capital(listed(needs.map(name => name.toLowerCase())))] as [
            string,
            string,
          ],
        ]
      : []),
    ['Costs us', money(thing.cost, 2)],
    ...(thing.price
      ? [['Sells for', money(thing.price, 2)] as [string, string]]
      : []),
    ['Ask for more at', `${askAt(thing)}${unitOf(thing)}`],
    ['On the shelves', money(thing.on * thing.cost, 2)],
    ...(thing.coming
      ? [
          [
            'On its way',
            `${thing.coming.count}${unitOf(thing)}, ${monthDay(thing.coming.day)}`,
          ] as [string, string],
        ]
      : []),
  ];
  return (
    <>
      <Sky
        back={{ to: '/stock', name: 'All stock' }}
        title={thing.name}
        lead={`${thing.on.toLocaleString()}${unitOf(thing)} left at ${thing.at}. That’s ${many(left, 'working day')}, and ${
          thing.coming
            ? `more ${isOverdue(office, thing) ? 'was due' : 'comes'} on ${dayThe(thing.coming.day)}`
            : `${supplier ? 'an order' : 'a new batch'} takes ${thing.lead}`
        }.`}
        actions={
          <>
            <Button as={Link} to={`/count?at=${thing.id}`}>
              <Icon name="clipboard-list" />
              <span>Count it</span>
            </Button>
            <Button as={Link} color="primary" to={`/order/${thing.id}`}>
              {supplier ? 'Order more' : `Ask for ${thing.batch} more`}
            </Button>
          </>
        }
      />
      <div className="page item">
        <Card className="item-facts">
          <div className="item-art">
            <Picture id={thing.id} size={170} />
          </div>
          <Bristles thing={thing} />
          <p className={isLow(office, thing) ? 'is-bad' : 'is-quiet'}>
            {short > 0
              ? `${capital(short === 1 ? 'a day' : manyWords(short, 'day'))} short of ${thing.coming ? 'what’s coming' : supplier ? 'an order' : 'a new batch'}`
              : `It lasts until more can be here`}
          </p>
          <Facts facts={facts} />
        </Card>
        <div className="piled">
          <Level thing={thing} />
          <Card title="What’s happened to it">
            <Story entries={thing.story} />
          </Card>
        </div>
      </div>
    </>
  );
}
