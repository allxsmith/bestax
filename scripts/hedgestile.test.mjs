// Hedgestile's arithmetic (templates/hedgestile/src/plan): the seeded runs,
// the sums and the sentences that hold them.
import { describe, expect, it } from 'vitest';
import * as figures from '../templates/hedgestile/src/plan/figures.ts';
import * as goals from '../templates/hedgestile/src/plan/goals.ts';
import * as model from '../templates/hedgestile/src/plan/model.ts';
import * as write from '../templates/hedgestile/src/plan/write.ts';

const {
  AGE,
  at,
  buysOf,
  changesOf,
  COLLEGE_AT,
  DEBTS,
  FIRST_CHOICES,
  FIRST_GIVENS,
  FIRST_VERSIONS,
  goalPage,
  goalsOf,
  headline,
  houseMoves,
  INCOME,
  limitTotal,
  LINES,
  money,
  monthOf,
  movesOf,
  NEVER,
  over,
  OWNED,
  payOff,
  PUT_AWAY,
  RANGES,
  resultOf,
  roundMoney,
  run,
  RUNS,
  shortMoney,
  skyOf,
  spentIn,
  START_YEAR,
  STUDENT,
  summary,
  TOTALS,
  usualOf,
  versionLine,
  whatIfHeadline,
  when,
  WORTH,
  yearSummary,
} = { ...figures, ...model, ...write, ...goals };

const first = run(FIRST_CHOICES, FIRST_GIVENS);
const limits = Object.fromEntries(LINES.map(({ id, limit }) => [id, limit]));
const withChoices = choices => ({ ...FIRST_CHOICES, ...choices });
const withGivens = givens => ({ ...FIRST_GIVENS, ...givens });
const lasts = choices => resultOf(withChoices(choices), FIRST_GIVENS).lasts;

describe('the sums', () => {
  it('add up to what the pages say', () => {
    expect(TOTALS).toEqual({
      owned: 255_500,
      owed: 27_900,
      worth: 227_600,
      income: 8_450,
      living: 5_670,
      debts: 780,
      left: 2_000,
    });
    expect(WORTH.at(-1)).toBe(TOTALS.worth);
    expect(WORTH).toHaveLength(25);
  });

  it('put away exactly what a usual month leaves', () => {
    const away = PUT_AWAY.reduce((sum, { amount }) => sum + amount, 0);
    expect(away).toBe(TOTALS.left);
    expect(over(FIRST_CHOICES, FIRST_GIVENS)).toBe(0);
    expect(over(withChoices({ save: 1_300 }), FIRST_GIVENS)).toBe(200);
    expect(over(FIRST_CHOICES, { extra: 150 })).toBe(150);
  });

  it('send every dollar that comes in somewhere', () => {
    const out =
      LINES.reduce((sum, { spent }) => sum + usualOf(spent), 0) +
      DEBTS.reduce((sum, { pays }) => sum + pays, 0) +
      PUT_AWAY.reduce((sum, { amount }) => sum + amount, 0);
    expect(out).toBe(INCOME.reduce((sum, { amount }) => sum + amount, 0));
  });
});

describe('the runs', () => {
  it('give the same answer for the same plan', () => {
    const again = run(FIRST_CHOICES, FIRST_GIVENS);
    expect(again.years).toEqual(first.years);
    expect(again.outAt).toEqual(first.outAt);
    expect(first.lasts).toBe(80);
  });

  it('start from today and go to the last age', () => {
    const last = first.years.at(-1);
    expect(first.years[0]).toEqual({
      year: START_YEAR,
      age: AGE,
      nine: 168_400,
      three: 168_400,
      half: 168_400,
      one: 168_400,
    });
    expect(last.age).toBe(95);
    expect(last.year).toBe(2083);
  });

  it('count every run once', () => {
    expect(first.lasted + first.outAt.length).toBe(RUNS);
    expect(first.houseAt).toHaveLength(RUNS);
    expect(first.collegeYears).toHaveLength(RUNS);
  });

  it('draw each hill under the one behind it', () => {
    for (const { nine, three, half, one } of first.years) {
      expect(nine).toBeLessThanOrEqual(three);
      expect(three).toBeLessThanOrEqual(half);
      expect(half).toBeLessThanOrEqual(one);
    }
  });

  it('answer a change the way a change should be answered', () => {
    expect(lasts({ save: 1_200 })).toBe(82);
    expect(lasts({ stopAt: 65 })).toBe(90);
    expect(lasts({ stopAt: 60, save: 1_600 })).toBe(72);
    expect(lasts({ spend: 4_900 })).toBe(90);
    expect(lasts({ save: 1_300, stopAt: 65, college: 300 })).toBe(92);
    expect(lasts({ returns: 3 })).toBeLessThan(80);
    expect(lasts({ returns: 5 })).toBeGreaterThan(80);
  });

  it('leave earlier years as they were when the money must last longer', () => {
    const longer = run(FIRST_CHOICES, withGivens({ lastTo: 100 }));
    expect(longer.years.slice(0, first.years.length)).toEqual(first.years);
    expect(longer.years.at(-1).age).toBe(100);
  });

  it('pay the pension while work goes on past its age', () => {
    const late = withChoices({ stopAt: 75 });
    const half = givens => run(late, withGivens(givens)).stop.half;
    expect(half({ pension: 2_300 })).toBeGreaterThan(
      half({ pension: 0 }) + 8 * 12 * 2_300
    );
  });

  it('move the fund of a house that never comes to later life', () => {
    // No luck and no growth, so the sums can be done by hand.
    const plan = withChoices({ returns: 0, house: 0, save: 0, college: 0 });
    const givens = withGivens({
      deposit: 200_000,
      swing: 0,
      calmReturns: 0,
      calmSwing: 0,
    });
    const { years } = run(plan, givens);
    const stop = years.findIndex(({ age }) => age === plan.stopAt);
    const house = OWNED.find(({ id }) => id === 'house').amount;
    expect(years[stop].half - years[stop + 1].half).toBeCloseTo(
      12 * plan.spend - house,
      0
    );
  });

  it('walk one run that is there, and ends as it says', () => {
    const rough = first.walk('rough');
    expect(rough.outAt).toBe(86);
    expect(rough.pots).toHaveLength(first.years.length);
    expect(rough.pots.at(-1)).toBe(0);
    for (const kind of ['middling', 'good']) {
      const walked = first.walk(kind);
      expect(walked.outAt).toBeNull();
      expect(walked.pots.at(-1)).toBeGreaterThan(0);
    }
  });

  it('with no swing at all are one run a thousand times', () => {
    const still = run(
      FIRST_CHOICES,
      withGivens({ swing: 0, calmSwing: 0, calmReturns: 0 })
    );
    expect([0, 100]).toContain(still.lasts);
    expect(still.houseAt[0]).toBe(still.houseAt.at(-1));
    // 41,200 and 600 a month make 70,000 in 48 months.
    expect(still.houseAt[0]).toBe(48);
  });

  it('put each month’s house money in one place only', () => {
    const fourYears = plan => {
      const { years, houseAt } = run(
        withChoices({ save: 0, college: 0, returns: 0, ...plan }),
        withGivens({ swing: 0, calmSwing: 0, calmReturns: 0 })
      );
      return [houseAt[0], years[4].half];
    };
    const [, without] = fourYears({ house: 0 });
    // The 48th month makes the deposit to the dollar, so later life has none.
    expect(fourYears({ house: 600 })).toEqual([48, without]);
    // 24 months of 1,250 make 71,200: 1,200 over, and 24 months more of it.
    expect(fourYears({ house: 1_250 })).toEqual([
      24,
      without + 1_200 + 24 * 1_250,
    ]);
  });
});

describe('the debts', () => {
  it('are gone when the page says', () => {
    const asIs = payOff();
    expect(asIs.gone.map(when)).toEqual(['Mar 2028', 'Feb 2029', 'Sep 2032']);
    expect(Math.round(asIs.interest)).toBe(3_295);
    const other = payOff({ dearestFirst: true, extra: 150 });
    expect(other.gone.map(when)).toEqual(['Aug 2027', 'Apr 2028', 'Sep 2029']);
    expect(asIs.clear - other.clear).toBe(36);
    expect(Math.round(asIs.interest - other.interest)).toBe(1_314);
  });

  it.each([
    { dearestFirst: false, extra: 0 },
    { dearestFirst: true, extra: 0 },
    { dearestFirst: true, extra: 150 },
    { dearestFirst: true, extra: 500 },
  ])('take every dollar owed and no more: %o', way => {
    const { rows, interest, clear } = payOff(way);
    expect(rows).toHaveLength(clear + 1);
    expect(rows.at(-1)).toEqual([0, 0, 0]);
    // Nothing is paid that isn't owed: what's left only ever falls.
    for (let month = 1; month < rows.length; month += 1)
      rows[month].forEach((left, index) => {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left).toBeLessThanOrEqual(rows[month - 1][index]);
      });
    expect(interest).toBeGreaterThan(0);
  });

  it('leave more for later life once they go sooner', () => {
    const sooner = resultOf(
      FIRST_CHOICES,
      withGivens({ dearestFirst: true, extra: 150 })
    );
    expect(sooner.stop.half).toBeGreaterThan(first.stop.half);
  });
});

describe('the sentences', () => {
  it('say the plan as it is', () => {
    expect(headline(first)).toBe('The plan holds in 80 runs of 100.');
    expect(summary(FIRST_CHOICES, FIRST_GIVENS, first)).toBe(
      'Stop work at 63, spend $5,600 a month, and the money lasts to 95 in 80 of them. In the other 20 it runs out, half of those before 87.'
    );
  });

  it('say each goal as it is', () => {
    const [house, college, stop] = goalsOf(FIRST_CHOICES, FIRST_GIVENS);
    expect(house).toMatchObject({
      when: 'Sep 2030, give or take',
      count: 74,
      made: 'by the end of 2030',
      text: 'The $70,000 deposit is there between Mar 2030 and Apr 2031 in 8 runs of 10.',
      tip: 'Put $100 more a month in and it’s 6 months sooner.',
      isShort: false,
    });
    expect(college).toMatchObject({
      count: 0,
      text: 'The fund pays for about three of the four years, at $12,000 a year.',
      tip: '$100 more a month pays all four in 49 of 100.',
      isShort: true,
    });
    expect(stop).toMatchObject({
      when: '2051, at 63',
      count: 80,
      text: 'The middle run has $1.39 million by then. One in ten has under $841,000.',
      tip: 'Two more years at work makes it 90.',
    });
  });

  it('put the widest mover first, from a scale that holds them all', () => {
    const { moves, from } = movesOf(FIRST_CHOICES, FIRST_GIVENS);
    const widths = moves.map(({ better, worse }) => better.lasts - worse.lasts);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
    expect(moves[0].name).toBe('Return, a point either way');
    expect(from).toBe(50);
  });

  it('hold a mover whose ends are both under the plan', () => {
    // Work two more years here and the house is bought, so later life goes
    // without its fund. Work two less and there's too little to live on.
    const choices = withChoices({
      save: 0,
      stopAt: 55,
      spend: 3_000,
      house: 800,
      college: 0,
      returns: 0,
    });
    const givens = withGivens({
      deposit: 200_000,
      swing: 0,
      calmReturns: 0,
      calmSwing: 0,
      pension: 2_400,
      pensionAt: 60,
    });
    expect(resultOf(choices, givens).lasts).toBe(100);
    const { moves, from } = movesOf(choices, givens);
    const { worse, better } = moves.find(({ name }) => name.startsWith('Stop'));
    expect([worse.lasts, better.lasts]).toEqual([0, 0]);
    expect(from).toBe(0);
  });

  it('draw a few round lines under a sky of any height', () => {
    expect(skyOf(2_300_000)).toEqual({ top: 2_700_000, step: 500_000 });
    for (const most of [0, 9e5, 4e6, 3e7, 1.19e8, 1.65e8, 9e9]) {
      const { top, step } = skyOf(most);
      expect(top).toBeGreaterThan(most);
      expect(top / step).toBeLessThan(6);
    }
  });

  it('say what December came to, and which months went over', () => {
    const december = monthOf(11, limits);
    expect(spentIn(11)).toBe(5_997);
    expect(december.headline).toBe('December ran $277 over.');
    expect(december.summary).toBe(
      '$5,997 spent against a limit of $5,720. Trips and fun and everything else did it.'
    );
    expect(yearSummary(limits)).toBe(
      'Averaged $5,670 against a limit of $5,720. July, August and December went over.'
    );
    const wide = { ...limits, trips: 2_000 };
    expect(yearSummary(wide)).toContain('No month went over.');
    expect(limitTotal(wide)).toBe(7_320);
  });

  it('say what $100 a month buys', () => {
    expect(buysOf(FIRST_CHOICES, FIRST_GIVENS).map(({ gain }) => gain)).toEqual(
      [
        '6 months sooner',
        'All four years, in 49 of 100',
        '82 runs of 100 last',
        '6 months sooner gone',
      ]
    );
  });

  it('say a version by what sets it apart', () => {
    expect(
      FIRST_VERSIONS.map(({ choices }) => versionLine(choices, FIRST_CHOICES))
    ).toEqual([
      'Stop at 63, save $1,100',
      'Stop at 60, save $1,600',
      'Stop at 63, spend $4,900',
    ]);
    // Beside another plan in use, two of them never read alike.
    expect(
      FIRST_VERSIONS.map(({ choices }) =>
        versionLine(choices, FIRST_VERSIONS[1].choices)
      )
    ).toEqual([
      'Stop at 63, save $1,100',
      'Stop at 60, save $1,600',
      'Stop at 63, save $1,100, spend $4,900',
    ]);
    expect(
      changesOf(FIRST_CHOICES, withChoices({ stopAt: 65, save: 1_300 }))
    ).toEqual(['save', 'stopAt']);
  });

  it('say whether a try is better, worse or the same', () => {
    const better = resultOf(withChoices({ stopAt: 65 }), FIRST_GIVENS);
    expect(whatIfHeadline(first, better, 1)).toBe('90 of 100, up from 80.');
    expect(whatIfHeadline(better, first, 1)).toBe('80 of 100, down from 90.');
    expect(whatIfHeadline(first, first, 1)).toBe(
      '80 of 100, the same as planned.'
    );
    expect(whatIfHeadline(first, first, 0)).toBe('80 of 100, as planned.');
  });

  it('write figures the way people read them', () => {
    expect(money(-27_900)).toBe('−$27,900');
    expect(roundMoney(840_584)).toBe('$841,000');
    expect(roundMoney(1_390_756)).toBe('$1.39 million');
    expect(shortMoney(0)).toBe('$0');
    expect(shortMoney(250_000)).toBe('$250K');
    expect(shortMoney(1_500_000)).toBe('$1.5M');
    expect(when(1)).toBe('Jan 2027');
    expect(when(COLLEGE_AT + 1)).toBe(`Sep ${STUDENT.starts}`);
  });
});

// A visitor can set each figure at either end of its range, and the pages have
// to say something true there too.
describe('a plan at the ends of its ranges', () => {
  const ends = name => [RANGES[name].min, RANGES[name].max];
  const plans = Object.keys(FIRST_CHOICES).flatMap(name =>
    ends(name).map(value => [name, value, withChoices({ [name]: value }), {}])
  );
  const givens = Object.keys(FIRST_GIVENS)
    .filter(name => RANGES[name])
    .flatMap(name =>
      ends(name).map(value => [name, value, FIRST_CHOICES, { [name]: value }])
    );

  it.each([...plans, ...givens])('%s at %d', (_, __, choices, some) => {
    const all = withGivens(some);
    const result = resultOf(choices, all);
    const { moves, from } = movesOf(choices, all);
    const words = [
      summary(choices, all, result),
      ...goalsOf(choices, all).flatMap(goal => [
        goal.when,
        goal.made,
        goal.text,
        goal.tip,
      ]),
      ...['house', 'college', 'stop-work'].flatMap(id => {
        const page = goalPage(id, choices, all);
        for (const { count } of page.chart.bars) {
          expect(count).toBeGreaterThanOrEqual(0);
          expect(count).toBeLessThanOrEqual(100);
        }
        expect(page.chart.bars.length).toBeLessThanOrEqual(10);
        return [
          page.title,
          page.lead,
          page.chart.text,
          page.after.text,
          ...page.changes.list.flatMap(({ name, note, value }) => [
            name,
            note,
            value,
          ]),
        ];
      }),
      ...buysOf(choices, all).flatMap(({ gain, text }) => [gain, text]),
      ...moves.flatMap(({ worse, better }) => [worse.text, better.text]),
    ].join('\n');
    expect(words).not.toMatch(/NaN|undefined|Infinity|99999|1035\d/);
    expect(words).not.toMatch(/\$-|--| {2}/);
    for (const { worse, better } of moves) {
      expect(worse.lasts).toBeGreaterThanOrEqual(from);
      expect(worse.lasts).toBeLessThanOrEqual(result.lasts);
      expect(better.lasts).toBeGreaterThanOrEqual(result.lasts);
    }
  });

  it('offers only changes its sliders can make', () => {
    const ends = withChoices({
      save: RANGES.save.max,
      stopAt: RANGES.stopAt.max,
      spend: RANGES.spend.min,
      house: RANGES.house.max,
      college: RANGES.college.max,
    });
    const near = withChoices({ stopAt: RANGES.stopAt.max - 1 });
    expect(goalPage('stop-work', near, FIRST_GIVENS).toTry).toMatchObject({
      name: 'Work one more year',
      tries: { stopAt: RANGES.stopAt.max },
    });
    for (const id of ['stop-work', 'college'])
      expect(goalPage(id, ends, FIRST_GIVENS)).toMatchObject({
        changes: { list: [] },
        toTry: undefined,
      });
    expect(goalPage('house', ends, FIRST_GIVENS).toTry.tries).toEqual({
      house: RANGES.house.max - 100,
    });
  });

  it('says a house that never comes', () => {
    const none = withChoices({ house: 0 });
    const far = withGivens({ deposit: 200_000 });
    expect(at(resultOf(none, far).houseAt, 0.5)).toBe(NEVER);
    const [house] = goalsOf(none, far);
    expect(house).toMatchObject({ year: null, count: 0, isShort: true });
    expect(houseMoves(none, far, 100).moved).toBe('Still not reached');
    expect(goalPage('house', none, far).title).toBe(
      'A house, but not before work stops.'
    );
  });
});
