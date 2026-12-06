import { render } from '@testing-library/react';
import {
  BarValueLabel,
  FittedLabelList,
  barGapIn,
  barLabelFits,
  type BarLabelFit,
} from '../barLabels';

const fit: BarLabelFit = {
  format: value => String(value),
  axisId: 0,
  slots: 1,
  vertical: false,
  inside: false,
};
const sideBySide = { ...fit, slots: 2 };

describe('barGapIn', () => {
  it('reads barGap as pixels or a share of the band, 4 by default', () => {
    expect(barGapIn(sideBySide, 100)).toBe(4);
    expect(barGapIn({ ...sideBySide, barGap: 10 }, 100)).toBe(10);
    expect(barGapIn({ ...sideBySide, barGap: '20%' }, 100)).toBe(20);
    expect(barGapIn({ ...sideBySide, barGap: '12' }, 100)).toBe(12);
    expect(barGapIn({ ...sideBySide, barGap: 'wide' }, 100)).toBe(4);
  });

  it('leaves no gap where the gaps would leave the bars no room', () => {
    // A 100 px band keeps 10% at each edge, 80 px for the bars and the gap.
    expect(barGapIn({ ...sideBySide, barGap: 79 }, 100)).toBe(79);
    expect(barGapIn({ ...sideBySide, barGap: 80 }, 100)).toBe(0);
    expect(
      barGapIn({ ...sideBySide, barGap: 50, barCategoryGap: '30%' }, 100)
    ).toBe(0);
  });

  it('shares the whole band among bars of a set size', () => {
    expect(barGapIn({ ...sideBySide, barSize: 30 }, 100)).toBe(4);
    expect(barGapIn({ ...sideBySide, barSize: 30, barGap: 40 }, 100)).toBe(0);
  });
});

describe('barLabelFits', () => {
  it('gives a lone bar’s label its whole band, less the padding', () => {
    // A 45 px band: 5 characters (36 px) and the padding (4) fit, 6 don't.
    expect(barLabelFits(fit, '12345', { width: 10, height: 40 }, 45)).toBe(
      true
    );
    expect(barLabelFits(fit, '123456', { width: 10, height: 40 }, 45)).toBe(
      false
    );
  });

  it('gives side-by-side bars their own width and the gap to the next', () => {
    // A 100 px band holds two 38 px bars, 4 px apart: 42 px to the next.
    const box = { width: 38, height: 40 };
    expect(barLabelFits(sideBySide, '12345', box, 100)).toBe(true);
    expect(barLabelFits(sideBySide, '123456', box, 100)).toBe(false);
    // Measured by its size, whichever way the bar runs.
    expect(
      barLabelFits(sideBySide, '12345', { width: -38, height: -40 }, 100)
    ).toBe(true);
  });

  it('counts no more of the gap than the next category leaves', () => {
    // No category gap: two 35 px bars, 30 px apart, fill the 100 px band,
    // so a bar's last neighbor is the next category's first, touching it.
    const edgeToEdge = { ...sideBySide, barGap: 30, barCategoryGap: 0 };
    const box = { width: 35, height: 40 };
    expect(barLabelFits(edgeToEdge, '1234', box, 100)).toBe(true);
    expect(barLabelFits(edgeToEdge, '12345', box, 100)).toBe(false);
  });

  it('fits a vertical chart’s label by its height, between the bars above and below', () => {
    const vertical = { ...fit, vertical: true };
    // A 16 px band holds a line of text (12 px) and the padding.
    expect(
      barLabelFits(vertical, 'a long label', { width: 5, height: 10 }, 16)
    ).toBe(true);
    expect(barLabelFits(vertical, '1', { width: 5, height: 5 }, 15)).toBe(
      false
    );
  });

  it('fits a stacked label inside its own bar', () => {
    const inside = { ...fit, inside: true };
    expect(barLabelFits(inside, '12', { width: 40, height: 20 }, 50)).toBe(
      true
    );
    expect(barLabelFits(inside, '12', { width: 40, height: 10 }, 50)).toBe(
      false
    );
  });
});

describe('BarValueLabel', () => {
  it('draws the label where there are no bands to measure, outside a chart', () => {
    const { container } = render(
      <svg>
        <BarValueLabel
          fit={fit}
          viewBox={{ x: 0, y: 0, width: 1, height: 1 }}
          value="far too long to fit"
        />
      </svg>
    );
    expect(container.querySelector('text')).toHaveTextContent(
      'far too long to fit'
    );
  });

  it('draws nothing outside a chart, which gives a label list no labels', () => {
    const { container } = render(
      <svg>
        <FittedLabelList fit={fit} dataKey="value" />
      </svg>
    );
    expect(container.querySelector('text')).toBeNull();
  });

  it('draws nothing without a box to write in', () => {
    const { container } = render(
      <svg>
        <BarValueLabel fit={fit} value="1" />
      </svg>
    );
    expect(container.querySelector('text')).toBeNull();
  });
});
