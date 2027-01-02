import {
  Container,
  Paragraph,
  Stat,
  Stats,
  Title,
} from '@allxsmith/bestax-bulma';
import { useFaucet } from '../faucet.tsx';
import type { Activity, Level } from '../fittings/types.ts';
import { clock, count, number } from '../format.ts';
import { usePalette } from '../palette.ts';
import { WaterTower } from '../scenes/water-tower';
import { COIN, DROP } from '../site.ts';

/** What there is to hand out now, which a low reservoir holds down. */
export const inTank = (level: Level) => Math.min(level.left, level.reservoir);

/** How long the reservoir lasts, at the pace of the seven days before today. */
function lasts(level: Level, activity: Activity) {
  const week = activity.days.slice(-8, -1);
  const given = week.reduce((sum, day) => sum + day.given, 0);
  if (level.reservoir < DROP) return 'less than one claim';
  if (given === 0) return 'no claims last week';
  const days = Math.floor((level.reservoir * week.length) / given);
  return `about ${count(days, 'day')} at last week’s pace`;
}

const Hills = () => (
  <svg
    viewBox="0 0 1440 220"
    preserveAspectRatio="none"
    className="hills"
    aria-hidden="true"
  >
    <path d="M0 120Q200 40 420 96T820 84T1180 60T1440 110V220H0Z" />
    <path d="M0 160Q260 96 520 146T1000 128T1440 150V220H0Z" />
    <path d="M0 200Q360 156 720 186T1440 184V220H0Z" />
  </svg>
);

/** What is left today, the claims so far, and the reservoir behind them. */
function Figures({ className = '' }: { className?: string }) {
  const { level, activity } = useFaucet();
  const isLoading = !level || !activity;
  return (
    <Stats className={`well-figures ${className}`}>
      <Stat
        label={`${COIN} left today`}
        value={level && number(inTank(level))}
        description={
          level &&
          `of ${number(level.allowance)}, filled at ${clock(level.refillsAt)} UTC`
        }
        loading={isLoading}
      />
      <Stat
        label="claims today"
        value={activity?.claimsToday}
        description={`${DROP} ${COIN} each`}
        loading={isLoading}
      />
      <Stat
        label="in the reservoir"
        value={level && number(level.reservoir)}
        description={level && activity && lasts(level, activity)}
        loading={isLoading}
      />
    </Stats>
  );
}

/** A phone has no room for the last two beside the tower, so they go below. */
export const MoreFigures = () => <Figures className="more-figures" />;

/** The day's tank on its tower, and the three figures that say what's in it. */
export function Hero() {
  const { level } = useFaucet();
  const palette = usePalette();
  const left = level ? inTank(level) : 0;
  return (
    <div className="well-hero">
      <Hills />
      <Container className="well-hero-in">
        <div className="well-hero-words">
          <Title as="h1" mb="0">
            Test ETH, on tap
          </Title>
          <Paragraph>
            Build and break things on the Ethereum test network without paying
            for it. Half a coin a day, once you sign in.
          </Paragraph>
        </div>
        <div className="tower">
          <WaterTower
            palette={palette}
            level={level ? (left / level.allowance) * 100 : 0}
            label={
              level
                ? `A water tank on a tower, with ${number(left)} of today’s ${number(level.allowance)} ${COIN} left in it.`
                : ''
            }
          />
        </div>
        <Figures />
      </Container>
    </div>
  );
}
