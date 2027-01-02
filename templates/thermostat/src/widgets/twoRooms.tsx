import { LineChart } from '@allxsmith/bestax-charts';
import { choice, defineWidget } from '../blocks/widget-board';
import { AXIS, BLUE, GRID, RED } from '../composites/chart';
import { Key, Keys } from '../composites/Key';
import { useWords } from '../data/words';
import { useDay } from './useDay';
import { useRoomBy, useRoomOptions } from './useRooms';

export const twoRooms = defineWidget({
  id: 'two-rooms',
  name: 'Two rooms',
  about: 'Side by side through the day.',
  icon: 'table-columns',
  sizes: ['wide', 'large'],
  settings: {
    one: choice('One room', useRoomOptions, 'living'),
    other: choice('The other', useRoomOptions, 'work'),
  },
  component: function TwoRooms({ settings, size }) {
    const { degrees, hour } = useWords();
    const one = useRoomBy(settings.one);
    const other = useRoomBy(settings.other);
    const ones = useDay(one.id);
    const others = useDay(other.id);
    return (
      <>
        <Keys>
          <Key color={RED}>{one.name}</Key>
          <Key color={BLUE}>{other.name}</Key>
        </Keys>
        <LineChart
          label={`${one.name} and ${other.name} through today`}
          data={ones.map(({ at, inside }, index) => ({
            at: hour(at),
            one: inside,
            other: others[index]?.inside,
          }))}
          dataKey="at"
          series={[
            { name: 'one', label: one.name, color: RED },
            { name: 'other', label: other.name, color: BLUE },
          ]}
          hasDots={false}
          valueFormatter={degrees}
          gridProps={GRID}
          height={size === 'large' ? 270 : 96}
          xAxisProps={{ ...AXIS, interval: 35, tickMargin: 4, height: 20 }}
          yAxisProps={{
            ...AXIS,
            width: 36,
            tickMargin: 4,
            domain: ['dataMin - 2', 'dataMax + 2'],
            tickCount: size === 'large' ? 5 : 3,
          }}
          chartProps={{ margin: { top: 6, right: 4, bottom: 0, left: 0 } }}
        />
      </>
    );
  },
});
