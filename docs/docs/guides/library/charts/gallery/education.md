---
title: Education
sidebar_label: Education
sidebar_position: 12
description: Test scores in each class, a year's change by subject, how a final grade adds up, attendance through the school year, an online course's funnel, a learner's progress and the electives students choose.
---

# Education

Charts for a gradebook, a school office or an online course: how the scores spread, who turned up,
and how far people get. The schools, the classes, the course and every number are made up. Where an
example needs a class of students, a few lines of seeded random numbers draw them.

---

## Grades

### Scores in Each Class

One test, taken by several classes, with a dot for every student and a diamond at each class's median.
A strip plot like this keeps every score on show, where an average would hide that one class is
split into a group that got it and a group that didn't. A scatter chart needs a number to place a
point across, so each class has one, `xValueFormatter` turns it back into the class's name, and a
little seeded scatter to either side keeps equal scores from landing on each other. Class C is the
class to look at: its median sits in among the others', and hardly anyone scored near it.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // students on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(21);
  // The sum of three draws bunches up around the middle.
  const around = (middle: number, size: number) =>
    middle + ((random() + random() + random()) / 1.5 - 1) * size;

  // Each class's size, and the score its students gather around. Class C
  // gathers around two.
  const classes: [string, number, number[]][] = [
    ['Class A', 26, [74]],
    ['Class B', 24, [79]],
    ['Class C', 28, [58, 90]],
    ['Class D', 25, [70]],
  ];
  const students = classes.flatMap(([, size, middles], i) =>
    Array.from({ length: size }, (_, j) => ({
      place: i + 1 + (random() - 0.5) * 0.5,
      score: Math.min(
        100,
        Math.round(
          around(middles[j % middles.length], middles.length > 1 ? 12 : 24)
        )
      ),
    }))
  );
  const medians = classes.map((_, i) => {
    const scores = students
      .filter(student => Math.round(student.place) === i + 1)
      .map(student => student.score)
      .sort((a, b) => a - b);
    const middle = scores.length / 2;
    return {
      place: i + 1,
      score: (scores[Math.ceil(middle) - 1] + scores[Math.floor(middle)]) / 2,
    };
  });

  return (
    <ScatterChart
      label="Test scores by class"
      description={`The medians are ${medians.map((m, i) => `${m.score} in ${classes[i][0]}`).join(', ')}. Class C's scores fall in two groups, with few between them.`}
      series={[
        { name: 'Student', color: 'link', data: students },
        {
          name: 'Class median',
          color: 'warning',
          shape: 'diamond',
          data: medians,
        },
      ]}
      dataKey={{ x: 'place', y: 'score' }}
      xValueFormatter={value => classes[Math.round(value) - 1]?.[0] ?? ''}
      xAxisProps={{ domain: [0.5, 4.5], ticks: [1, 2, 3, 4], interval: 0 }}
      yAxisProps={{ domain: [40, 100], ticks: [40, 60, 80, 100] }}
      xAxisLabel="Class"
      yAxisLabel="Score"
      scatterProps={{ fillOpacity: 0.7 }}
      hasLegend
      height={360}
    />
  );
}
```

### From Fall to Spring

A year group's average score in each subject, in the fall and again in the spring. A line chart with
only two points on its x axis is a slope chart, and the slopes are what it's for: which subjects
rose, which fell and which changed places. Bars would show the same numbers and leave you to work
out each change. The averages sit close together, so the axis covers just their range, and `padding`
in `xAxisProps` brings the two terms in from the edges.

```tsx live
function example() {
  const subjects = [
    { name: 'Math', fall: 68, spring: 77, color: 'link' },
    { name: 'Science', fall: 72, spring: 75, color: 'success' },
    { name: 'Reading', fall: 79, spring: 81, color: 'warning' },
    { name: 'History', fall: 76, spring: 71, color: 'danger' },
    { name: 'Languages', fall: 65, spring: 67, color: 'grey' },
  ] as const;
  const change = (s: (typeof subjects)[number]) => s.spring - s.fall;
  const sorted = [...subjects].sort((a, b) => change(b) - change(a));
  const most = sorted[0];
  const least = sorted[sorted.length - 1];

  // A row per term, with a key per subject.
  const terms = (['fall', 'spring'] as const).map(term => ({
    term: term === 'fall' ? 'Fall' : 'Spring',
    ...Object.fromEntries(subjects.map(s => [s.name, s[term]])),
  }));

  return (
    <LineChart
      label="Average score by subject, fall and spring"
      description={`${most.name} rose the most, by ${change(most)} points, and ${least.name} fell by ${-change(least)}.`}
      data={terms}
      dataKey="term"
      series={subjects.map(({ name, color }) => ({ name, color }))}
      curveType="linear"
      strokeWidth={3}
      xAxisProps={{ padding: { left: 60, right: 60 } }}
      yAxisProps={{ domain: [60, 85], ticks: [60, 65, 70, 75, 80, 85] }}
      xAxisLabel="Term"
      yAxisLabel="Average score"
      hasLegend
      height={340}
    />
  );
}
```

### How a Final Grade Adds Up

One student's grade, built from its parts. Each part counts for a share of the grade, so what it
adds is its score times that share: a strong final exam at 30% does more than perfect homework at
15%. `type="waterfall"` starts each bar where the last one ended, so the parts climb to the grade,
the one row marked `standalone`, which starts from zero. `orientation="vertical"` puts the parts
down the side, where their names have room.

```tsx live
function example() {
  // Each part's weight, and the student's score in it out of 100.
  const parts = [
    { part: 'Homework', weight: 0.15, score: 96 },
    { part: 'Quizzes', weight: 0.15, score: 82 },
    { part: 'Lab reports', weight: 0.2, score: 91 },
    { part: 'Midterm', weight: 0.2, score: 78 },
    { part: 'Final exam', weight: 0.3, score: 93 },
  ];
  const points = parts.map(({ part, weight, score }) => ({
    part: `${part} (${Math.round(weight * 100)}%)`,
    points: Math.round(weight * score * 10) / 10,
  }));
  const grade =
    Math.round(points.reduce((sum, row) => sum + row.points, 0) * 10) / 10;

  return (
    <BarChart
      label="What each part adds to a final grade"
      description={`The parts add up to ${grade} out of 100, and the final exam adds the most.`}
      type="waterfall"
      orientation="vertical"
      grid="vertical"
      data={[
        ...points,
        {
          part: 'Final grade',
          points: grade,
          standalone: true,
          color: 'success',
        },
      ]}
      dataKey="part"
      series={[{ name: 'points', label: 'Points', color: 'link' }]}
      labels={{ total: 'So far' }}
      // Room past 100 for the last label.
      xAxisProps={{ domain: [0, 110], ticks: [0, 20, 40, 60, 80, 100] }}
      yAxisProps={{ width: 100 }}
      xAxisLabel="Points out of 100"
      yAxisLabel="Part"
      showLabels
      height={320}
    />
  );
}
```

---

## The School Year

### Attendance Through the Year

The share of a made-up school's students who were in, every school day of the year. A heatmap with a
column per week and a row per weekday is a calendar on its side, so two kinds of pattern show at
once: down a column for a bad week, and along a row for a bad day of the week. Winter's sick weeks
stand out as a faint block, Fridays run fainter than the rest, and so do the days either side of a
break. Days with no school have no row in the data, so they draw as empty cells. The scale starts at
80% rather than zero, or every day would look the same.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // school year on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(3);
  const date = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  // The weeks with no school, counting from the first: a fall break, two
  // weeks in winter and one in spring.
  const breaks = [8, 16, 17, 30];

  const weeks = Array.from({ length: 40 }, (_, week) =>
    date.format(Date.UTC(2025, 8, 1 + week * 7))
  );
  const days = weeks.flatMap((name, week) =>
    weekdays.flatMap((weekday, day) => {
      // The year starts on a Tuesday, after a Monday holiday.
      if (breaks.includes(week) || (week === 0 && day === 0)) return [];
      const beforeBreak = breaks.includes(week + 1) && day === 4;
      const afterBreak = breaks.includes(week - 1) && day === 0;
      const sick = [20, 21, 22].includes(week);
      const missing =
        0.04 +
        (day === 4 ? 0.02 : 0) +
        (beforeBreak || afterBreak ? 0.05 : 0) +
        (sick ? 0.07 : 0) +
        random() * 0.03;
      return [{ week: name, weekday, present: 1 - missing }];
    })
  );
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const average = days.reduce((sum, day) => sum + day.present, 0) / days.length;
  const lowest = days.reduce((a, b) => (b.present < a.present ? b : a));

  return (
    <Heatmap
      label="Attendance on every school day"
      description={`Attendance averages ${percent.format(average)} and is lowest in the week of ${lowest.week}, at ${percent.format(lowest.present)} on its lowest day.`}
      data={days}
      dataKey={{ x: 'week', y: 'weekday', value: 'present' }}
      xCategories={weeks}
      yCategories={weekdays}
      domain={[0.8, 1]}
      highColor="success"
      valueFormatter={value => percent.format(value)}
      valueLabel="Present"
      xAxisLabel="Week of"
      yAxisLabel="Day"
      labels={{ empty: 'No school' }}
      height={260}
    />
  );
}
```

### What Students Choose

The electives a year group signed up for, by department. A treemap gives each one an area to match
its students, and keeps a department's electives together in one color, so the big choices and the
big departments show at the same time. With this many electives, a pie would be a wheel of slivers.
A small tile leaves its name out where it won't fit, and the tooltip and the data table have them
all.

```tsx live
function example() {
  const departments = [
    {
      name: 'Arts',
      color: 'link',
      children: [
        { name: 'Drawing', value: 46 },
        { name: 'Theater', value: 38 },
        { name: 'Choir', value: 27 },
        { name: 'Ceramics', value: 21 },
      ],
    },
    {
      name: 'Technology',
      color: 'success',
      children: [
        { name: 'Programming', value: 52 },
        { name: 'Robotics', value: 31 },
        { name: 'Woodwork', value: 18 },
      ],
    },
    {
      name: 'Languages',
      color: 'warning',
      children: [
        { name: 'Spanish', value: 41 },
        { name: 'Japanese', value: 24 },
        { name: 'Latin', value: 9 },
      ],
    },
    {
      name: 'Society',
      color: 'danger',
      children: [
        { name: 'Psychology', value: 34 },
        { name: 'Economics', value: 22 },
        { name: 'Debate', value: 14 },
      ],
    },
  ];
  const electives = departments.flatMap(d => d.children);
  const favorite = electives.reduce((a, b) => (b.value > a.value ? b : a));

  return (
    <Treemap
      label="Students in each elective"
      description={`${favorite.name} is the most popular, with ${favorite.value} students.`}
      data={departments}
      labels={{ name: 'Elective', value: 'Students' }}
      height={340}
    />
  );
}
```

---

## An Online Course

### From Enrolling to Finishing

How many of a made-up online course's learners got to each point, from signing up to the
certificate. A funnel suits a run of stages nobody can skip, since each one is as wide as the people
still there, and where it narrows is where they left. Here that's before the first lesson and again
at the first project, which is where a course team would look. `showLabels` writes each
stage's count on it, and the tooltip gives the stage as a share of everyone who enrolled.

```tsx live
function example() {
  const stages = [
    { name: 'Enrolled', value: 2400, color: 'link' },
    { name: 'Watched a lesson', value: 1650, color: 'info' },
    { name: 'Handed in a project', value: 860, color: 'primary' },
    { name: 'Took the final quiz', value: 640, color: 'success' },
    { name: 'Got the certificate', value: 590, color: 'warning' },
  ] as const;
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const finished = stages[stages.length - 1].value / stages[0].value;

  return (
    <FunnelChart
      label="Learners at each stage of the course"
      description={`${percent.format(finished)} of the people who enrolled got the certificate.`}
      data={stages.map(stage => ({ ...stage }))}
      labels={{ name: 'Stage', value: 'Learners', share: 'Of enrolled' }}
      funnelProps={{ lastShapeType: 'rectangle' }}
      showLabels
      hasLegend
      height={340}
    />
  );
}
```

### A Learner's Progress

One learner partway through the same course, with a ring for each unit and how much of it they've
done. Every unit is out of the same 100%, so `max` sets what a whole ring stands for, and the track
behind each bar shows what's left. The rings stop short of a full circle, `startAngle={90}`
to `endAngle={-180}`, which gives the values a straight edge to start from. A radial bar chart is
for a glance at a few values like these. To compare lengths closely, a bar chart does better, since
an outer ring is longer than an inner one at the same share.

```tsx live
function example() {
  // The lessons done and the lessons in each unit, the last unit first,
  // since the chart draws the first from the inside out.
  const units = [
    { name: 'Unit 5: Final project', done: 1, lessons: 4, color: 'danger' },
    { name: 'Unit 4: Color', done: 4, lessons: 8, color: 'warning' },
    { name: 'Unit 3: Layout', done: 6, lessons: 10, color: 'success' },
    { name: 'Unit 2: Type', done: 11, lessons: 12, color: 'info' },
    { name: 'Unit 1: Basics', done: 6, lessons: 6, color: 'link' },
  ] as const;
  const total = (key: 'done' | 'lessons') =>
    units.reduce((sum, unit) => sum + unit[key], 0);

  return (
    <RadialBarChart
      label={`Course progress: ${total('done')} of ${total('lessons')} lessons done`}
      showLabel
      description="The first unit is finished, the next two are well along, and the final project is just begun."
      data={units.map(({ name, done, lessons, color }) => ({
        name,
        value: Math.round((done / lessons) * 100),
        color,
      }))}
      max={100}
      unit="%"
      startAngle={90}
      endAngle={-180}
      labels={{ name: 'Unit', value: 'Done' }}
      chartProps={{ innerRadius: '25%' }}
      hasLegend
      showLabels
      height={340}
    />
  );
}
```
