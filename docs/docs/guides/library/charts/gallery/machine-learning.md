---
title: Machine Learning
sidebar_label: Machine Learning
sidebar_position: 18
description: Training against validation loss, a confusion matrix, precision against recall, calibration, two models under different conditions, what moved one prediction and what accuracy costs to run.
---

# Machine Learning

Charts for a training run's page, a model card or a review before a launch: whether a model has
learned enough, what it gets wrong, and which one to ship. The models, the data they're tested on
and every score are made up. Where an example needs predictions, a few lines of seeded random
numbers draw them, and it works the curves out from those, in code you could point at your own.

---

## Training

### Training Against Validation

The loss after each pass over the data, on the examples the model learns from and on ones it never
sees. The gap between the lines is the point. Both fall at first, and then the validation loss turns
up while the training loss keeps falling, which is the model starting to memorize. The reference
line marks the pass with the lowest validation loss, the one whose weights you'd keep, and the
example finds it from the data. The validation line is dashed as well as a different color.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // run on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(17);

  // The training loss falls toward a floor. The validation loss follows it
  // down, then climbs as the model starts to memorize.
  const epochs = Array.from({ length: 40 }, (_, i) => {
    const learned = 2.1 * Math.exp(-i / 6);
    return {
      epoch: i + 1,
      training: 0.16 + learned + (random() - 0.5) * 0.04,
      validation:
        0.34 +
        learned +
        0.0006 * Math.max(0, i - 8) ** 2 +
        (random() - 0.5) * 0.07,
    };
  });
  const best = epochs.reduce((a, b) => (b.validation < a.validation ? b : a));

  return (
    <LineChart
      label="Loss by epoch"
      description={`The validation loss is lowest at epoch ${best.epoch}, ${best.validation.toFixed(2)}, and climbs after it while the training loss keeps falling.`}
      data={epochs}
      dataKey="epoch"
      series={[
        { name: 'training', label: 'Training', color: 'link' },
        {
          name: 'validation',
          label: 'Validation (dashed)',
          color: 'warning',
          strokeDasharray: '5 5',
        },
      ]}
      referenceLines={[{ x: best.epoch, label: `Epoch ${best.epoch}` }]}
      valueFormatter={value => value.toFixed(2)}
      hasDots={false}
      xAxisProps={{ ticks: [1, 10, 20, 30, 40] }}
      yAxisProps={{ domain: [0, 2.5], ticks: [0, 0.5, 1, 1.5, 2, 2.5] }}
      xAxisLabel="Epoch"
      yAxisLabel="Loss"
      hasLegend
      height={320}
    />
  );
}
```

---

## Mistakes

### Confusion Matrix

What a fruit classifier said against what each picture was. Every row is a fruit, and its cells are
where the pictures of it ended up, so the diagonal is what the model got right and everything off it
is a mistake with a name: it takes quinces for pears far more than pears for quinces. Each cell is
shaded and labeled as a share of its row rather than a count, so a fruit with few pictures reads the
same as one with many.

```tsx live
function example() {
  const fruits = ['Apple', 'Pear', 'Quince', 'Plum', 'Fig'];
  // How many pictures of the row's fruit the model called the column's.
  const counts = [
    [412, 11, 6, 9, 2],
    [14, 338, 21, 1, 6],
    [9, 47, 118, 0, 6],
    [8, 0, 1, 221, 20],
    [1, 2, 3, 17, 137],
  ];
  const cells = counts.flatMap((row, r) => {
    const pictures = row.reduce((sum, count) => sum + count, 0);
    return row.map((count, c) => ({
      actual: fruits[r],
      predicted: fruits[c],
      share: count / pictures,
    }));
  });
  const worst = cells
    .filter(cell => cell.actual !== cell.predicted)
    .reduce((a, b) => (b.share > a.share ? b : a));
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  return (
    <Heatmap
      label="What the classifier called each fruit"
      description={`Its most common mistake is calling a ${worst.actual.toLowerCase()} a ${worst.predicted.toLowerCase()}, ${percent.format(worst.share)} of the time.`}
      data={cells}
      dataKey={{ x: 'predicted', y: 'actual', value: 'share' }}
      domain={[0, 1]}
      highColor="link"
      valueFormatter={value => percent.format(value)}
      valueLabel="Share of the actual fruit"
      xAxisLabel="Predicted"
      yAxisLabel="Actual"
      showLabels
      height={360}
    />
  );
}
```

### Precision Against Recall

Two made-up models that flag fraud, each tried at every threshold. Recall is the share of the fraud
a model catches, and precision is the share of its flags that are right, and catching more costs
precision, so a model is a curve rather than a point. The higher curve is the better model wherever
you plan to run it. The dashed line is what flagging at random would score, the share of payments
that are fraud. Fraud is rare here, which is why the chart is this one: accuracy would look fine for
a model that never flags a thing.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // scores on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(11);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // Each payment's score from a model: fraud scores higher, and further
  // above the rest the better the model.
  const fraud = 300;
  const honest = 2700;
  const curve = (gap: number) => {
    const scores = [
      ...Array.from({ length: fraud }, () => ({
        score: normal(gap, 1),
        isFraud: true,
      })),
      ...Array.from({ length: honest }, () => ({
        score: normal(0, 1),
        isFraud: false,
      })),
    ].sort((a, b) => b.score - a.score);
    // Flag payments from the highest score down, and note the precision each
    // time another twentieth of the fraud is caught.
    const precision: number[] = [];
    let caught = 0;
    scores.forEach(({ isFraud }, i) => {
      if (!isFraud) return;
      caught += 1;
      if (caught % (fraud / 20) === 0) precision.push(caught / (i + 1));
    });
    return precision;
  };
  const a = curve(2.6);
  const b = curve(1.8);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const points = a.map((precision, i) => ({
    recall: percent.format((i + 1) / 20),
    a: precision,
    b: b[i],
  }));
  const at80 = points[15];

  return (
    <LineChart
      label="Precision against recall for two models"
      description={`To catch ${at80.recall} of the fraud, ${percent.format(at80.a)} of Model A's flags are right, and ${percent.format(at80.b)} of Model B's.`}
      data={points}
      dataKey="recall"
      series={[
        { name: 'a', label: 'Model A', color: 'link' },
        { name: 'b', label: 'Model B', color: 'success' },
      ]}
      referenceLines={[
        {
          y: fraud / (fraud + honest),
          label: 'Flagging at random',
          labelPosition: 'insideBottomLeft',
        },
      ]}
      valueFormatter={value => percent.format(value)}
      xAxisProps={{ ticks: ['5%', '25%', '50%', '75%', '100%'] }}
      yAxisProps={{ domain: [0, 1], ticks: [0, 0.25, 0.5, 0.75, 1] }}
      curveType="linear"
      hasDots={false}
      xAxisLabel="Recall"
      yAxisLabel="Precision"
      hasLegend
      height={340}
    />
  );
}
```

### Calibration

Whether a model's confidence means what it says. The predictions are grouped by how sure the model
was, and the solid line is how often each group came true. A model that says 80% ought to be right
80% of the time, along the dashed line. This one comes up short of it at the top and over it at the
bottom, so it's surer than it should be at both ends. The bars behind count the predictions in each
group, on an axis of their own, since a group of a few says little.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // predictions on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(23);

  // Each prediction's confidence, more of them near the ends, and whether it
  // came true, less often at the top than it claims and more at the bottom.
  const predictions = Array.from({ length: 6000 }, () => {
    const u = random() * 2 - 1;
    const confidence = 0.5 + 0.5 * Math.sign(u) * Math.abs(u) ** 0.6;
    const chance = 0.5 + (confidence - 0.5) * 0.68;
    return { confidence, isTrue: random() < chance };
  });
  const groups = Array.from({ length: 10 }, (_, i) => {
    const group = predictions.filter(
      p => Math.min(9, Math.floor(p.confidence * 10)) === i
    );
    return {
      confidence: `${i * 10}–${(i + 1) * 10}%`,
      predictions: group.length,
      claimed: group.reduce((sum, p) => sum + p.confidence, 0) / group.length,
      observed: group.filter(p => p.isTrue).length / group.length,
    };
  });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const top = groups[groups.length - 1];

  return (
    <ComposedChart
      label="How often predictions came true, by confidence"
      description={`When the model was ${percent.format(top.claimed)} sure on average, it was right ${percent.format(top.observed)} of the time.`}
      data={groups}
      dataKey="confidence"
      series={[
        {
          name: 'predictions',
          label: 'Predictions',
          color: 'grey',
          type: 'bar',
          yAxisId: 'right',
        },
        {
          name: 'claimed',
          label: 'Claimed (dashed)',
          color: 'warning',
          strokeDasharray: '5 5',
        },
        { name: 'observed', label: 'Came true', color: 'link' },
      ]}
      hasRightYAxis
      curveType="linear"
      valueFormatter={value => percent.format(value)}
      rightValueFormatter={value => value.toLocaleString('en-US')}
      yAxisProps={{ domain: [0, 1], ticks: [0, 0.25, 0.5, 0.75, 1] }}
      rightYAxisProps={{ domain: [0, 4000], ticks: [0, 1000, 2000] }}
      xAxisProps={{ ticks: ['0–10%', '30–40%', '60–70%', '90–100%'] }}
      barProps={{ fillOpacity: 0.5 }}
      xAxisLabel="Confidence"
      rightYAxisLabel="Predictions"
      hasLegend
      height={340}
    />
  );
}
```

---

## Choosing a Model

### Two Models, Condition by Condition

Two made-up models that read road signs, scored on pictures taken in different conditions. One
overall score would call them level. A radar chart shows the shape of each instead: Model A leads by
day and up close, and Model B holds up in the dark, the rain and the blur, which may matter more
where you mean to use it. Every spoke is the same measure on the same scale, which a radar needs to
be fair. `radiusAxisProps` starts the scale at 40% so the shapes come apart, so compare the gaps and
not the areas.

```tsx live
function example() {
  const conditions = [
    { condition: 'Day', a: 97, b: 91 },
    { condition: 'Close', a: 98, b: 92 },
    { condition: 'Far', a: 84, b: 78 },
    { condition: 'Night', a: 68, b: 81 },
    { condition: 'Rain', a: 74, b: 84 },
    { condition: 'Blur', a: 66, b: 79 },
    { condition: 'Hidden', a: 79, b: 61 },
  ];
  const average = (model: 'a' | 'b') =>
    Math.round(
      conditions.reduce((sum, row) => sum + row[model], 0) / conditions.length
    );

  return (
    <RadarChart
      label="Accuracy by condition for two models"
      description={`Model A averages ${average('a')}% and Model B ${average('b')}%. Model A is ahead by day, and Model B at night, in rain and in blur.`}
      data={conditions}
      dataKey="condition"
      series={[
        { name: 'a', label: 'Model A', color: 'link' },
        {
          name: 'b',
          label: 'Model B (dashed)',
          color: 'warning',
          strokeDasharray: '5 5',
        },
      ]}
      unit="%"
      radiusAxisProps={{ domain: [40, 100] }}
      angleAxisLabel="Condition"
      hasDots
      hasLegend
      height={360}
    />
  );
}
```

### What Moved One Prediction

Why a made-up model priced one house the way it did. It starts from the average price of the houses
it learned from, and each feature pushes the estimate up or down from there until it gets to this
house's price. A waterfall draws a sum like that, with each bar starting where the last one ended,
and `orientation="vertical"` leaves room for the features' names. A row's own `color` tells a push
up from a push down, and the two rows marked `standalone` are the start and the end.

```tsx live
function example() {
  const average = 312;
  // What each feature adds to this house's price, in thousands, from the
  // largest push to the smallest.
  const pushes = [
    { feature: 'Floor area', dollars: 64 },
    { feature: 'District', dollars: 41 },
    { feature: 'Age', dollars: -22 },
    { feature: 'Road noise', dollars: -17 },
    { feature: 'Garden', dollars: 11 },
    { feature: 'Station', dollars: -9 },
  ];
  const estimate = pushes.reduce((sum, push) => sum + push.dollars, average);

  return (
    <BarChart
      label="What moved one house's estimate"
      description={`From an average of $${average}K, the features move the estimate to $${estimate}K.`}
      type="waterfall"
      orientation="vertical"
      grid="none"
      data={[
        {
          feature: 'Average',
          dollars: average,
          standalone: true,
          color: 'grey',
        },
        ...pushes.map(push => ({
          ...push,
          color: push.dollars > 0 ? 'success' : 'danger',
        })),
        {
          feature: 'Estimate',
          dollars: estimate,
          standalone: true,
          color: 'link',
        },
      ]}
      dataKey="feature"
      series={[{ name: 'dollars', label: 'Change', color: 'link' }]}
      labels={{ total: 'So far' }}
      valueFormatter={value => `${value < 0 ? '-' : ''}$${Math.abs(value)}K`}
      xAxisProps={{ domain: [0, 520], ticks: [0, 100, 200, 300, 400] }}
      yAxisProps={{ width: 90 }}
      xAxisLabel="Price"
      yAxisLabel="Feature"
      showLabels
      height={360}
    />
  );
}
```

### What Accuracy Costs

Made-up models by what they cost to run and how often they're right, each point sized by how long an
answer takes. The line joins the models nothing else beats, the ones where paying more is the only
way to do better, and a model under the line is a bad buy whatever you have to spend. Costs run from
cents to dollars, so the x axis is a log scale, which gives each tenfold step the same room. The
example works out which models belong on the line, and draws it with Recharts `ReferenceLine`s, each
a `segment` from one model to the next. The letter by each point is the label of a `ReferenceDot`
with no fill or stroke of its own. Both are imported from `recharts` and passed as the chart's
children.

```tsx live
import { ReferenceDot, ReferenceLine } from 'recharts';

function example() {
  // Dollars per thousand answers, accuracy in percent, and the middle wait
  // for an answer in milliseconds.
  const models = [
    { model: 'Model A', cost: 0.04, accuracy: 71.5, wait: 40 },
    { model: 'Model B', cost: 0.09, accuracy: 70.2, wait: 150 },
    { model: 'Model C', cost: 0.15, accuracy: 79.8, wait: 90 },
    { model: 'Model D', cost: 0.4, accuracy: 78.1, wait: 210 },
    { model: 'Model E', cost: 0.7, accuracy: 86.3, wait: 260 },
    { model: 'Model F', cost: 1.8, accuracy: 84.9, wait: 700 },
    { model: 'Model G', cost: 2.6, accuracy: 89.4, wait: 620 },
    { model: 'Model H', cost: 7.5, accuracy: 90.6, wait: 1400 },
  ];
  // The models in order of cost that are more accurate than every cheaper
  // one.
  const frontier = [...models]
    .sort((a, b) => a.cost - b.cost)
    .filter((model, i, sorted) =>
      sorted.slice(0, i).every(cheaper => cheaper.accuracy < model.accuracy)
    );
  const worthIt = new Set(frontier);
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });

  return (
    <ScatterChart
      label="Accuracy against the cost of a thousand answers"
      description={`${frontier.length} of the ${models.length} models are worth paying for: ${frontier.map(m => m.model).join(', ')}. Another model beats each of the rest for less.`}
      series={[
        {
          name: 'Worth paying for',
          color: 'link',
          data: models.filter(model => worthIt.has(model)),
        },
        {
          name: 'Beaten for less',
          color: 'grey',
          shape: 'diamond',
          data: models.filter(model => !worthIt.has(model)),
        },
      ]}
      dataKey={{ x: 'cost', y: 'accuracy', z: 'wait' }}
      nameKey="model"
      xValueFormatter={value => dollars.format(value)}
      unit="%"
      zUnit=" ms"
      xAxisProps={{
        scale: 'log',
        domain: [0.01, 10],
        ticks: [0.01, 0.1, 1, 10],
      }}
      yAxisProps={{ domain: [65, 95], ticks: [65, 75, 85, 95] }}
      xAxisLabel="Cost of a thousand answers"
      yAxisLabel="Accuracy"
      zAxisLabel="Wait for an answer"
      pointSizeRange={[60, 600]}
      hasLegend
      height={360}
    >
      {frontier.slice(1).map((model, i) => (
        <ReferenceLine
          key={model.model}
          segment={[
            { x: frontier[i].cost, y: frontier[i].accuracy },
            { x: model.cost, y: model.accuracy },
          ]}
          stroke="var(--bulma-link)"
          strokeDasharray="4 4"
        />
      ))}
      {models.map(model => (
        <ReferenceDot
          key={model.model}
          x={model.cost}
          y={model.accuracy}
          // About the size of the point, so the letter sits clear of it.
          r={6 + 0.3 * Math.sqrt(model.wait)}
          fill="none"
          stroke="none"
          label={{
            value: model.model.replace('Model ', ''),
            position: worthIt.has(model) ? 'top' : 'bottom',
            fontSize: 13,
            fill: 'var(--bulma-text)',
          }}
        />
      ))}
    </ScatterChart>
  );
}
```
