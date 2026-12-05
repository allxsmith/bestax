import { render } from '@testing-library/react';
import { BarValueLabel, barLabelFits, type BarLabelFit } from '../barLabels';

const fit: BarLabelFit = {
  format: value => String(value),
  axisId: 0,
  slots: 1,
  vertical: false,
  inside: false,
};

describe('barLabelFits', () => {
  it('gives a lone bar’s label its whole band, padding included', () => {
    // A 50 px band: 5 characters (36 px) and the padding (8) fit, 6 don't.
    expect(barLabelFits(fit, '12345', { width: 10, height: 40 }, 50)).toBe(
      true
    );
    expect(barLabelFits(fit, '123456', { width: 10, height: 40 }, 50)).toBe(
      false
    );
  });

  it('gives side-by-side bars their own width, whatever the gap', () => {
    const sideBySide = { ...fit, slots: 2 };
    // A 24 px bar: 2 characters (14.4 px) and the padding (8) fit, 3 don't.
    expect(barLabelFits(sideBySide, '12', { width: 24, height: 40 }, 50)).toBe(
      true
    );
    expect(barLabelFits(sideBySide, '123', { width: 24, height: 40 }, 50)).toBe(
      false
    );
  });

  it('measures a negative bar by its size', () => {
    expect(
      barLabelFits({ ...fit, slots: 2 }, '12', { width: -24, height: -40 }, 50)
    ).toBe(true);
  });

  it('fits a vertical chart’s label by its height, between the bars above and below', () => {
    const vertical = { ...fit, vertical: true };
    // A 25 px band holds a line of text (12 px) and its padding.
    expect(
      barLabelFits(vertical, 'a long label', { width: 5, height: 10 }, 25)
    ).toBe(true);
    expect(barLabelFits(vertical, '1', { width: 5, height: 5 }, 10)).toBe(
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

  it('draws nothing without a box to write in', () => {
    const { container } = render(
      <svg>
        <BarValueLabel fit={fit} value="1" />
      </svg>
    );
    expect(container.querySelector('text')).toBeNull();
  });
});
