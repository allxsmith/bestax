import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import { SectionBox } from '../blocks/section-box';
import { Standings } from '../blocks/standings';
import type { Division } from '../data/league';
import { TABLES, streak } from '../data/season';

/** Points difference with its sign, green above zero and red below, so it reads by the sign too. */
export function Diff({ value }: { value: number }) {
  return (
    <Span
      textColor={value > 0 ? 'success' : value < 0 ? 'danger' : undefined}
      colorShade={value === 0 ? undefined : 'on-scheme'}
      textWeight="semibold"
    >
      {value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0'}
    </Span>
  );
}

const pct = (w: number, l: number) =>
  (w / (w + l || 1)).toFixed(3).replace(/^0/, '');

/**
 * A division's table in a box. The full table has every column and each
 * team's last five; the short one, for the home page, has wins, losses and
 * the points difference.
 */
export function DivisionTable({
  division,
  full,
  level = 'h2',
}: {
  division: Division;
  full?: boolean;
  level?: 'h2' | 'h3';
}) {
  const lines = TABLES[division];
  return (
    <SectionBox
      title={`${division} Division`}
      note={
        full
          ? 'Each team played the other five twice'
          : 'Top four went to the playoffs'
      }
      level={level}
      flush
    >
      <Standings
        label={`${division} Division standings`}
        sortedBy="w"
        cutAfter={4}
        cutLabel={full ? 'Playoff line' : 'Playoffs'}
        columns={
          full
            ? [
                { key: 'w', label: 'W', title: 'Matches won', onPhone: true },
                { key: 'l', label: 'L', title: 'Matches lost', onPhone: true },
                { key: 'pct', label: 'Pct', title: 'Share of matches won' },
                { key: 'games', label: 'Games', title: 'Games won and lost' },
                {
                  key: 'diff',
                  label: '+/-',
                  title: 'Points for less points against',
                  onPhone: true,
                },
                { key: 'streak', label: 'Strk', title: 'Current streak' },
              ]
            : [
                { key: 'w', label: 'W', title: 'Matches won', onPhone: true },
                { key: 'l', label: 'L', title: 'Matches lost', onPhone: true },
                {
                  key: 'diff',
                  label: '+/-',
                  title: 'Points for less points against',
                  onPhone: true,
                },
              ]
        }
        rows={lines.map((line, place) => ({
          team: line.team,
          form: full ? line.results.slice(-5) : undefined,
          badge:
            place < 4 ? (
              <Tag
                size="small"
                isRounded
                isLight
                color={place === 0 ? 'warning' : undefined}
              >
                {place === 0 && <Icon name="crown" size="small" />}
                <span>
                  {division[0]}
                  {place + 1}
                </span>
              </Tag>
            ) : undefined,
          values: {
            w: line.w,
            l: line.l,
            pct: pct(line.w, line.l),
            games: `${line.gw}–${line.gl}`,
            diff: <Diff value={line.diff} />,
            streak: streak(line.results),
          },
        }))}
      />
    </SectionBox>
  );
}
