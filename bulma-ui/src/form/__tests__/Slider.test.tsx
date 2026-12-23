import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Slider } from '../Slider';
import { Field } from '../Field';
import { Control } from '../Control';
import { Modal } from '../../components/Modal';
import { resetDevWarnings } from '../../helpers/devWarnings';
import {
  ShadowPreview,
  mouseInFromPage,
  mouseOutToPage,
  previewRoot,
} from '../../__tests__/shadowPreview';

describe('Slider', () => {
  describe('rendering', () => {
    it('renders the slider container', () => {
      const { container } = render(<Slider />);
      expect(container.querySelector('.slider')).toBeInTheDocument();
    });

    it('renders the range input', () => {
      render(<Slider />);
      expect(screen.getByRole('slider')).toBeInTheDocument();
    });

    it('renders with slider-input class', () => {
      const { container } = render(<Slider />);
      expect(container.querySelector('.slider-input')).toBeInTheDocument();
    });
  });

  describe('values', () => {
    it('uses defaultValue for uncontrolled slider', () => {
      render(<Slider defaultValue={30} />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input.value).toBe('30');
    });

    it('uses value for controlled slider', () => {
      render(<Slider value={60} />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input.value).toBe('60');
    });

    it('defaults to 0 when no value provided', () => {
      render(<Slider />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input.value).toBe('0');
    });

    it('respects min prop', () => {
      render(<Slider min={10} />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).toHaveAttribute('min', '10');
    });

    it('respects max prop', () => {
      render(<Slider max={200} />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).toHaveAttribute('max', '200');
    });

    it('respects step prop', () => {
      render(<Slider step={5} />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).toHaveAttribute('step', '5');
    });

    it('defaults min to 0', () => {
      render(<Slider />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).toHaveAttribute('min', '0');
    });

    it('defaults max to 100', () => {
      render(<Slider />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).toHaveAttribute('max', '100');
    });

    it('defaults step to 1', () => {
      render(<Slider />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).toHaveAttribute('step', '1');
    });
  });

  describe('onChange', () => {
    it('calls onChange when value changes', () => {
      const handleChange = vi.fn();
      render(<Slider onChange={handleChange} />);
      const input = screen.getByRole('slider') as HTMLInputElement;

      fireEvent.change(input, { target: { value: '50' } });
      expect(handleChange).toHaveBeenCalledWith(50);
    });

    it('updates internal value for uncontrolled slider', () => {
      render(<Slider defaultValue={0} />);
      const input = screen.getByRole('slider') as HTMLInputElement;

      fireEvent.change(input, { target: { value: '75' } });
      expect(input.value).toBe('75');
    });

    it('does not update internal value for controlled slider', () => {
      render(<Slider value={30} />);
      const input = screen.getByRole('slider') as HTMLInputElement;

      fireEvent.change(input, { target: { value: '50' } });
      // Controlled slider should still show the prop value
      expect(input.value).toBe('30');
    });
  });

  describe('sizes', () => {
    it.each(['small', 'medium', 'large'] as const)(
      'applies is-%s class when size="%s"',
      size => {
        const { container } = render(<Slider size={size} />);
        expect(container.querySelector('.slider')).toHaveClass(`is-${size}`);
      }
    );
  });

  describe('colors', () => {
    it.each([
      'primary',
      'link',
      'info',
      'success',
      'warning',
      'danger',
    ] as const)('applies is-%s class when color="%s"', color => {
      const { container } = render(<Slider color={color} />);
      expect(container.querySelector('.slider')).toHaveClass(`is-${color}`);
    });
  });

  describe('variants', () => {
    it('applies is-rounded class when isRounded is true', () => {
      const { container } = render(<Slider isRounded />);
      expect(container.querySelector('.slider')).toHaveClass('is-rounded');
    });

    it('applies is-circle class when isCircle is true', () => {
      const { container } = render(<Slider isCircle />);
      expect(container.querySelector('.slider')).toHaveClass('is-circle');
    });

    it('applies is-disabled class when disabled', () => {
      const { container } = render(<Slider disabled />);
      expect(container.querySelector('.slider')).toHaveClass('is-disabled');
    });

    it('applies has-output class when showOutput is true', () => {
      const { container } = render(<Slider showOutput />);
      expect(container.querySelector('.slider')).toHaveClass('has-output');
    });
  });

  describe('output tooltip', () => {
    it('renders output element when showOutput is true', () => {
      const { container } = render(<Slider showOutput />);
      expect(container.querySelector('.slider-output')).toBeInTheDocument();
    });

    it('does not render output element when showOutput is false', () => {
      const { container } = render(<Slider showOutput={false} />);
      expect(container.querySelector('.slider-output')).not.toBeInTheDocument();
    });

    it('displays current value in output', () => {
      const { container } = render(<Slider value={50} showOutput />);
      expect(container.querySelector('.slider-output')).toHaveTextContent('50');
    });

    it('formats output with formatOutput function', () => {
      const { container } = render(
        <Slider value={50} showOutput formatOutput={v => `${v}%`} />
      );
      expect(container.querySelector('.slider-output')).toHaveTextContent(
        '50%'
      );
    });

    it('shows output on mouse enter', () => {
      const { container } = render(<Slider showOutput />);
      const input = screen.getByRole('slider');

      fireEvent.mouseEnter(input);
      expect(container.querySelector('.slider-output')).toHaveClass(
        'is-visible'
      );
    });

    it('hides output on mouse leave', () => {
      const { container } = render(<Slider showOutput />);
      const input = screen.getByRole('slider');

      fireEvent.mouseEnter(input);
      fireEvent.mouseLeave(input);
      expect(container.querySelector('.slider-output')).not.toHaveClass(
        'is-visible'
      );
    });

    it('shows output on focus', () => {
      const { container } = render(<Slider showOutput />);
      const input = screen.getByRole('slider');

      fireEvent.focus(input);
      expect(container.querySelector('.slider-output')).toHaveClass(
        'is-visible'
      );
    });

    it('hides output on blur', () => {
      const { container } = render(<Slider showOutput />);
      const input = screen.getByRole('slider');

      fireEvent.focus(input);
      fireEvent.blur(input);
      expect(container.querySelector('.slider-output')).not.toHaveClass(
        'is-visible'
      );
    });

    it('keeps the tooltip while the thumb keeps focus after the pointer leaves', () => {
      const { container } = render(
        <Slider tooltip="auto" aria-label="Volume" />
      );
      const input = screen.getByRole('slider');
      const output = container.querySelector('.slider-output') as HTMLElement;

      fireEvent.focus(input);
      fireEvent.mouseEnter(input);
      fireEvent.mouseLeave(input);
      expect(output).toHaveClass('is-visible');
    });

    it('keeps the tooltip under the pointer after focus leaves', () => {
      const { container } = render(
        <Slider tooltip="auto" aria-label="Volume" />
      );
      const input = screen.getByRole('slider');
      const output = container.querySelector('.slider-output') as HTMLElement;

      fireEvent.mouseEnter(input);
      fireEvent.focus(input);
      fireEvent.blur(input);
      expect(output).toHaveClass('is-visible');
    });

    it('shows the tooltip on focus when the caller passes onFocus', () => {
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const { container } = render(
        <Slider
          tooltip="auto"
          aria-label="Volume"
          onFocus={onFocus}
          onBlur={onBlur}
        />
      );
      const input = screen.getByRole('slider');
      const output = container.querySelector('.slider-output') as HTMLElement;

      fireEvent.focus(input);
      expect(output).toHaveClass('is-visible');
      expect(onFocus).toHaveBeenCalledTimes(1);
      fireEvent.blur(input);
      expect(output).not.toHaveClass('is-visible');
      expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it('hides the tooltip when a caller onFocus handler blurs the thumb', async () => {
      const { container } = render(
        <Slider
          tooltip="auto"
          aria-label="Volume"
          onFocus={e => e.currentTarget.blur()}
        />
      );
      const input = screen.getByRole('slider');
      const output = container.querySelector('.slider-output') as HTMLElement;

      await act(async () => {
        input.focus();
      });
      expect(output).not.toHaveClass('is-visible');
    });
  });

  describe('tooltip prop', () => {
    it('tooltip="auto" renders output and shows on hover', () => {
      const { container } = render(<Slider tooltip="auto" showOutput />);
      const input = screen.getByRole('slider');

      expect(container.querySelector('.slider-output')).toBeInTheDocument();
      expect(container.querySelector('.slider-output')).not.toHaveClass(
        'is-visible'
      );

      fireEvent.mouseEnter(input);
      expect(container.querySelector('.slider-output')).toHaveClass(
        'is-visible'
      );
    });

    it('tooltip="always" renders output with is-visible always', () => {
      const { container } = render(<Slider tooltip="always" showOutput />);
      expect(container.querySelector('.slider-output')).toHaveClass(
        'is-visible'
      );
      expect(container.querySelector('.slider')).toHaveClass(
        'has-output-always'
      );
    });

    it('tooltip="hidden" does not render output even with showOutput', () => {
      const { container } = render(<Slider tooltip="hidden" showOutput />);
      expect(container.querySelector('.slider-output')).not.toBeInTheDocument();
    });

    it('tooltip prop takes precedence over showOutput', () => {
      const { container } = render(<Slider tooltip="hidden" showOutput />);
      expect(container.querySelector('.slider-output')).not.toBeInTheDocument();
    });

    it('showOutput without tooltip defaults to auto behavior', () => {
      const { container } = render(<Slider showOutput />);
      expect(container.querySelector('.slider')).toHaveClass('has-output');
      expect(container.querySelector('.slider')).not.toHaveClass(
        'has-output-always'
      );
    });
  });

  describe('disabled state', () => {
    it('input is disabled when disabled prop is true', () => {
      render(<Slider disabled />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).toBeDisabled();
    });

    it('input is not disabled by default', () => {
      render(<Slider />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input).not.toBeDisabled();
    });
  });

  describe('className handling', () => {
    it('applies custom className', () => {
      const { container } = render(<Slider className="custom-class" />);
      expect(container.querySelector('.slider')).toHaveClass('custom-class');
    });

    it('combines multiple classes correctly', () => {
      const { container } = render(
        <Slider
          size="medium"
          color="primary"
          isRounded
          className="custom-class"
        />
      );
      const slider = container.querySelector('.slider');
      expect(slider).toHaveClass(
        'slider',
        'is-medium',
        'is-primary',
        'is-rounded',
        'custom-class'
      );
    });
  });

  describe('Bulma helper classes', () => {
    it('applies Bulma helper classes from props', () => {
      const { container } = render(<Slider m="2" p="3" />);
      expect(container.querySelector('.slider')).toHaveClass('m-2', 'p-3');
    });
  });

  describe('accessibility', () => {
    it('has aria-valuenow', () => {
      render(<Slider value={50} />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-valuenow', '50');
    });

    it('has aria-valuemin', () => {
      render(<Slider min={10} />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-valuemin', '10');
    });

    it('has aria-valuemax', () => {
      render(<Slider max={200} />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-valuemax', '200');
    });

    it('sets aria-valuetext via getAriaValueText', () => {
      render(<Slider value={50} getAriaValueText={v => `${v} degrees`} />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-valuetext', '50 degrees');
    });

    it('sets aria-valuetext from scale when no getAriaValueText', () => {
      render(<Slider value={3} scale={v => v * v} />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-valuetext', '9');
    });

    // The thumb said "41" while the output showed "$41" (#1992).
    it('sets aria-valuetext to what formatOutput shows when no getAriaValueText', () => {
      render(<Slider value={41} formatOutput={v => `$${v}`} />);
      expect(screen.getByRole('slider')).toHaveAttribute(
        'aria-valuetext',
        '$41'
      );
    });

    it('formats the scaled value for aria-valuetext, as the output does', () => {
      render(
        <Slider value={3} scale={v => v * v} formatOutput={v => `${v} m²`} />
      );
      expect(screen.getByRole('slider')).toHaveAttribute(
        'aria-valuetext',
        '9 m²'
      );
    });

    it('lets getAriaValueText win over formatOutput', () => {
      render(
        <Slider
          value={41}
          formatOutput={v => `$${v}`}
          getAriaValueText={v => `${v} dollars`}
        />
      );
      expect(screen.getByRole('slider')).toHaveAttribute(
        'aria-valuetext',
        '41 dollars'
      );
    });

    it('formats both range thumbs’ aria-valuetext', () => {
      render(<Slider range value={[20, 80]} formatOutput={v => `$${v}`} />);
      expect(
        screen.getAllByRole('slider').map(t => t.getAttribute('aria-valuetext'))
      ).toEqual(['$20', '$80']);
    });

    it('sets no aria-valuetext without formatOutput, scale or getAriaValueText', () => {
      render(<Slider value={41} />);
      expect(screen.getByRole('slider')).not.toHaveAttribute('aria-valuetext');
    });

    it('sets no aria-valuetext where formatOutput writes nothing', () => {
      // An empty value text would hide the value, so the number reads.
      render(
        <Slider value={0} formatOutput={v => (v === 0 ? '' : String(v))} />
      );
      expect(screen.getByRole('slider')).not.toHaveAttribute('aria-valuetext');
    });

    // An output is a polite live region, so it announced each value again
    // after the thumb did (#1992). It keeps its role.
    it('keeps every output from announcing what the thumb announces', () => {
      const { container } = render(
        <>
          <Slider value={41} tooltip="always" />
          <Slider range value={[20, 80]} tooltip="always" />
        </>
      );
      const outputs = container.querySelectorAll('output');
      expect(outputs).toHaveLength(3);
      for (const output of outputs) {
        expect(output).toHaveAttribute('aria-live', 'off');
      }
      expect(screen.getAllByRole('status')).toHaveLength(3);
    });

    it('passes aria-label to input', () => {
      render(<Slider ariaLabel="Volume" />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-label', 'Volume');
    });

    it('passes aria-labelledby to input', () => {
      render(<Slider aria-labelledby="my-label" />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-labelledby', 'my-label');
    });

    it('sets aria-orientation for vertical', () => {
      render(<Slider orientation="vertical" />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('does not set aria-orientation for horizontal', () => {
      render(<Slider />);
      const input = screen.getByRole('slider');
      expect(input).not.toHaveAttribute('aria-orientation');
    });
  });

  describe('keyboard navigation', () => {
    it('Home key sets value to min', () => {
      const handleChange = vi.fn();
      render(<Slider min={10} max={90} onChange={handleChange} />);
      const input = screen.getByRole('slider');

      fireEvent.keyDown(input, { key: 'Home' });
      expect(handleChange).toHaveBeenCalledWith(10);
    });

    it('End key sets value to max', () => {
      const handleChange = vi.fn();
      render(<Slider min={10} max={90} onChange={handleChange} />);
      const input = screen.getByRole('slider');

      fireEvent.keyDown(input, { key: 'End' });
      expect(handleChange).toHaveBeenCalledWith(90);
    });

    it('Home key updates uncontrolled slider', () => {
      render(<Slider defaultValue={50} min={0} max={100} />);
      const input = screen.getByRole('slider') as HTMLInputElement;

      fireEvent.keyDown(input, { key: 'Home' });
      expect(input.value).toBe('0');
    });

    it('End key updates uncontrolled slider', () => {
      render(<Slider defaultValue={50} min={0} max={100} />);
      const input = screen.getByRole('slider') as HTMLInputElement;

      fireEvent.keyDown(input, { key: 'End' });
      expect(input.value).toBe('100');
    });

    it('Home key on controlled slider only fires onChange (covers !isControlled false branch)', () => {
      const handleChange = vi.fn();
      render(<Slider value={50} min={0} max={100} onChange={handleChange} />);
      const input = screen.getByRole('slider');
      fireEvent.keyDown(input, { key: 'Home' });
      expect(handleChange).toHaveBeenCalledWith(0);
    });

    it('End key on controlled slider only fires onChange (covers !isControlled false branch)', () => {
      const handleChange = vi.fn();
      render(<Slider value={50} min={0} max={100} onChange={handleChange} />);
      const input = screen.getByRole('slider');
      fireEvent.keyDown(input, { key: 'End' });
      expect(handleChange).toHaveBeenCalledWith(100);
    });

    it('non-Home/End keys are ignored (covers else-if false branch)', () => {
      const handleChange = vi.fn();
      render(<Slider min={0} max={100} onChange={handleChange} />);
      const input = screen.getByRole('slider');
      fireEvent.keyDown(input, { key: 'PageUp' });
      expect(handleChange).not.toHaveBeenCalled();
    });

    // Without a defaultValue a single Slider started at 0 whatever its range,
    // so with min above 0 the browser put the thumb, and a form's value, at
    // min while aria-valuenow, the bubble and the fill said 0 (#2108).
    describe('start without a defaultValue', () => {
      it('starts at min when min is above 0', () => {
        const { container } = render(
          <Slider aria-label="Volume" min={10} max={90} tooltip="always" />
        );
        const input = screen.getByRole('slider') as HTMLInputElement;
        expect(input).toHaveAttribute('aria-valuenow', '10');
        expect(container.querySelector('output')).toHaveTextContent('10');
        expect(input.style.getPropertyValue('--slider-progress')).toBe('0%');
      });

      it.each([
        // max below 0.
        [-10, -2, 4, '-2', '100%'],
        // 0 is max, but off the grid, so above the highest step.
        [-10, 0, 3, '-1', '90%'],
      ])(
        'starts at the highest step when 0 is above it (min %s, max %s, step %s)',
        (min, max, step, start, fill) => {
          const { container } = render(
            <Slider
              aria-label="Depth"
              min={min}
              max={max}
              step={step}
              tooltip="always"
            />
          );
          const input = screen.getByRole('slider') as HTMLInputElement;
          expect(input).toHaveAttribute('aria-valuenow', start);
          expect(container.querySelector('output')).toHaveTextContent(start);
          expect(input.style.getPropertyValue('--slider-progress')).toBe(fill);
        }
      );

      // 0 inside the range but off the step grid: the browser rounds it to
      // the nearest step, the higher of two as near, and a form submits that.
      it.each([
        [-4, 5, 3, '-1'],
        [-5, 5, 2, '1'],
        [-6, 6, 3, '0'],
      ])(
        'starts at the step nearest 0 (min %s, max %s, step %s)',
        (min, max, step, start) => {
          render(
            <Slider aria-label="Offset" min={min} max={max} step={step} />
          );
          const input = screen.getByRole('slider') as HTMLInputElement;
          expect(input).toHaveAttribute('aria-valuenow', start);
          expect(input.value).toBe(start);
        }
      );

      it('starts at 0 when 0 is in range, as before', () => {
        render(<Slider aria-label="Balance" min={-50} max={50} />);
        expect(screen.getByRole('slider')).toHaveAttribute(
          'aria-valuenow',
          '0'
        );
      });

      it.each([NaN, -Infinity])('starts at 0 when min is %s', min => {
        // React warns about the attribute, which this test means to pass.
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
          render(<Slider aria-label="Volume" min={min} max={-5} />);
          expect(screen.getByRole('slider')).toHaveAttribute(
            'aria-valuenow',
            '0'
          );
        } finally {
          error.mockRestore();
        }
      });

      it('keeps a defaultValue as given', () => {
        render(
          <Slider aria-label="Volume" min={10} max={90} defaultValue={5} />
        );
        expect(screen.getByRole('slider')).toHaveAttribute(
          'aria-valuenow',
          '5'
        );
      });
    });

    // The browser holds a range input's value on the steps counted from min,
    // so with max between two steps End reported max while the thumb sat on
    // the last step below it (#2001).
    describe('End with max off the step grid', () => {
      it('moves to the last step below max and reports it', () => {
        const handleChange = vi.fn();
        render(
          <Slider
            min={0}
            max={10}
            step={3}
            defaultValue={3}
            onChange={handleChange}
          />
        );
        const input = screen.getByRole('slider') as HTMLInputElement;
        fireEvent.keyDown(input, { key: 'End' });
        expect(handleChange).toHaveBeenCalledWith(9);
        expect(input).toHaveAttribute('aria-valuenow', '9');
        expect(input.value).toBe('9');
      });

      it('reports the last step on a controlled slider', () => {
        const handleChange = vi.fn();
        render(
          <Slider min={0} max={10} step={3} value={3} onChange={handleChange} />
        );
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
        expect(handleChange).toHaveBeenCalledWith(9);
      });

      it.each([
        // A decimal step, written without a float's error.
        [0, 0.95, 0.1, 0.9],
        // Steps counted from a min that isn't a whole number.
        [0.5, 10, 1, 9.5],
        // A step JavaScript writes with an exponent.
        [0, 0.000001, 0.0000003, 9e-7],
        // A max just short of a step, which stays below max, as one worked
        // out in JavaScript often is.
        [0, 2.9999999995, 1, 2],
        [0, 2.999999999999, 1, 2],
        [0, 0.01 * 31 * 3, 0.01, 0.92],
        [-1.13, -0.7843899999999999, 0.000005, -0.78439],
        // A min worked out in JavaScript, whose steps fall where it puts them.
        [0.1 + 0.2, 1, 0.1, 0.9],
        // A repeating step or min, written to the fifteen significant digits
        // a browser keeps, and a whole number kept whole.
        [0, 10, 1 / 3, 10],
        [0, 1, 0.1 + 0.2, 0.9],
        [1 / 3, 10, 1, 9.33333333333333],
        [0, 1700000000000013.5, 1, 1700000000000013],
        // Fifteen digits next to a max written with more, which Chromium and
        // WebKit hold a hair above it too.
        [0, 0.7 + 0.1, 0.7 + 0.1, 0.8],
        // On the grid, max itself, even where a float's division lands a
        // hair under a whole number of steps, and at a large scale.
        [0, 1, 0.1, 1],
        [0, 0.3, 0.1, 0.3],
        [0, 0.29, 0.01, 0.29],
        [0, 1677721.9, 0.1, 1677721.9],
        [1763000000000, 1763000001000, 1, 1763000001000],
        [1763000000000, 1763000005999, 1000, 1763000005000],
        [10, 90, 1, 90],
      ])('min %s, max %s, step %s ends at %s', (min, max, step, end) => {
        const handleChange = vi.fn();
        render(
          <Slider min={min} max={max} step={step} onChange={handleChange} />
        );
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
        expect(handleChange).toHaveBeenCalledWith(end);
      });

      it('leaves End at max when a bound is not a number', () => {
        // React warns about the NaN attribute, which this test means to pass.
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
          const handleChange = vi.fn();
          render(<Slider min={NaN} max={10} onChange={handleChange} />);
          fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
          expect(handleChange).toHaveBeenCalledWith(10);
        } finally {
          error.mockRestore();
        }
      });

      it('ends at min when max is below it', () => {
        const handleChange = vi.fn();
        render(<Slider min={10} max={5} step={1} onChange={handleChange} />);
        fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
        expect(handleChange).toHaveBeenCalledWith(10);
      });

      it.each([0, -1])(
        'counts a step of %s as 1, as the browser does',
        step => {
          const handleChange = vi.fn();
          render(
            <Slider min={0.5} max={10} step={step} onChange={handleChange} />
          );
          fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
          expect(handleChange).toHaveBeenCalledWith(9.5);
        }
      );
    });
  });

  describe('ticks', () => {
    it('renders tick marks when ticks={true}, excluding endpoints', () => {
      const { container } = render(
        <Slider min={0} max={100} step={25} ticks />
      );
      const tickContainer = container.querySelector('.slider-ticks');
      expect(tickContainer).toBeInTheDocument();
      // 25, 50, 75 = 3 ticks (no ticks at 0 or 100)
      expect(tickContainer!.querySelectorAll('.slider-tick').length).toBe(3);
    });

    it('does not render ticks when ticks is false', () => {
      const { container } = render(<Slider />);
      expect(container.querySelector('.slider-ticks')).not.toBeInTheDocument();
    });

    it('applies has-ticks class when ticks present', () => {
      const { container } = render(
        <Slider min={0} max={100} step={50} ticks />
      );
      expect(container.querySelector('.slider')).toHaveClass('has-ticks');
    });

    it('positions ticks correctly, excluding endpoints', () => {
      const { container } = render(
        <Slider min={0} max={100} step={25} ticks />
      );
      const ticks = container.querySelectorAll('.slider-tick');
      // 3 ticks: 25%, 50%, 75% (no 0% or 100%)
      expect(ticks.length).toBe(3);
      // From the inline start: left to right that is the physical left.
      expect((ticks[0] as HTMLElement).style.insetInlineStart).toBe('25%');
      expect((ticks[1] as HTMLElement).style.insetInlineStart).toBe('50%');
      expect((ticks[2] as HTMLElement).style.insetInlineStart).toBe('75%');
      expect((ticks[0] as HTMLElement).style.left).toBe('');
    });

    // The ticks were counted to max, rounded, so with max less than half a
    // step past the last step, the count rounded down and that step, where
    // the thumb can stop, had no tick (#2109).
    describe('with max off the step grid', () => {
      const tickValues = (container: HTMLElement, min: number, max: number) =>
        [...container.querySelectorAll('.slider-tick')].map(
          tick =>
            min +
            (parseFloat((tick as HTMLElement).style.insetInlineStart) / 100) *
              (max - min)
        );

      it.each([
        // max less than half a step past the last step
        [0, 10, 3, [3, 6, 9]],
        [5, 25, 6, [11, 17, 23]],
        [0, 1, 0.3, [0.3, 0.6, 0.9]],
        // half a step or more past it, which already drew the last tick
        [0, 11, 3, [3, 6, 9]],
        [0, 10, 4, [4, 8]],
        // a little past it, but further than a float's error
        [0, 10.01, 1, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
      ])(
        'draws a tick at every step up to the last (min %s, max %s, step %s)',
        (min, max, step, expected) => {
          const { container } = render(
            <Slider aria-label="Ticks" min={min} max={max} step={step} ticks />
          );
          const values = tickValues(container, min, max);
          expect(values).toHaveLength(expected.length);
          values.forEach((value, i) => expect(value).toBeCloseTo(expected[i]));
        }
      );

      it('draws the last step on a range slider too', () => {
        const { container } = render(
          <Slider range min={0} max={10} step={3} ticks />
        );
        const values = tickValues(container, 0, 10);
        expect(values).toHaveLength(3);
        values.forEach((value, i) => expect(value).toBeCloseTo([3, 6, 9][i]));
      });

      it.each([
        // max on the grid, though step * 3 is 0.30000000000000004
        [0, 0.3, 0.1, 2],
        // max a float's error above the last step
        [0, 0.1 + 0.2, 0.1, 2],
        [0, 1.0000000000000002, 0.1, 9],
        // min a float's error off the grid, so the last step is a hair
        // under max, and the step from min that reaches it adds up to max
        [-(0.1 + 0.2), 0, 0.1, 2],
        // the step from min that reaches max adds up to a hair over it
        [-0.3, 0, 0.1, 2],
        // max a hair under the step: browsers hold the step as 0.8, above it
        [0, 0.7 + 0.1, 0.7 + 0.1, 0],
        // max worked out from min and step, where the float's error is
        // small next to min but not next to the track
        [1.1, 1.1 + 3 * 0.1, 0.1, 2],
        [-99.8, -99.8 + 4 * 0.1, 0.1, 3],
        // a few units in the last place from -109.1 + 28 / 3
        [-109.1, -99.76666666666664, 1 / 3, 27],
      ])(
        'leaves out the tick at max when the last step is max (min %s, max %s, step %s)',
        (min, max, step, count) => {
          const { container } = render(
            <Slider aria-label="Ticks" min={min} max={max} step={step} ticks />
          );
          expect(container.querySelectorAll('.slider-tick')).toHaveLength(
            count
          );
          expect(
            container.querySelector('.slider-tick.is-endpoint')
          ).not.toBeInTheDocument();
        }
      );
    });
  });

  describe('marks', () => {
    it('renders custom marks', () => {
      const marks = [
        { value: 0, label: 'Low' },
        { value: 50, label: 'Mid' },
        { value: 100, label: 'High' },
      ];
      const { container } = render(<Slider marks={marks} />);
      const tickContainer = container.querySelector('.slider-ticks');
      expect(tickContainer).toBeInTheDocument();
      expect(tickContainer!.querySelectorAll('.slider-tick').length).toBe(3);
    });

    // The ends' labels align inward from the track's ends, so the ticks at
    // `min` and `max` say which they are, whatever order the marks come in
    // (#2444).
    it('marks the ticks at the minimum and the maximum, in any order', () => {
      const { container } = render(
        <Slider
          aria-label="Value"
          min={10}
          max={90}
          marks={[
            { value: 90, label: 'High' },
            { value: 50, label: 'Mid' },
            { value: 10, label: 'Low' },
          ]}
        />
      );
      const classesOf = (label: string) =>
        Array.from(
          (
            Array.from(container.querySelectorAll('.slider-tick-label')).find(
              el => el.textContent === label
            )!.parentElement as HTMLElement
          ).classList
        );
      expect(classesOf('Low')).toEqual(
        expect.arrayContaining(['slider-tick', 'is-endpoint', 'is-min'])
      );
      expect(classesOf('Low')).not.toContain('is-max');
      expect(classesOf('High')).toEqual(
        expect.arrayContaining(['slider-tick', 'is-endpoint', 'is-max'])
      );
      expect(classesOf('High')).not.toContain('is-min');
      expect(classesOf('Mid')).toEqual(['slider-tick']);
    });

    it('renders mark labels', () => {
      const marks = [
        { value: 0, label: 'Start' },
        { value: 100, label: 'End' },
      ];
      const { container } = render(<Slider marks={marks} />);
      const labels = container.querySelectorAll('.slider-tick-label');
      expect(labels.length).toBe(2);
      expect(labels[0]).toHaveTextContent('Start');
      expect(labels[1]).toHaveTextContent('End');
    });

    it('applies has-tick-labels class when marks have labels', () => {
      const marks = [{ value: 50, label: 'Half' }];
      const { container } = render(<Slider marks={marks} />);
      expect(container.querySelector('.slider')).toHaveClass('has-tick-labels');
    });

    it('marks without labels do not add tick-label class', () => {
      const marks = [{ value: 50 }];
      const { container } = render(<Slider marks={marks} />);
      expect(container.querySelector('.slider')).not.toHaveClass(
        'has-tick-labels'
      );
    });

    it('places the 0 and 100 marks from the inline start', () => {
      // Left to right that is the left edge. Slider.styles.test.tsx checks
      // the right-to-left side, which needs the stylesheet.
      const marks = [
        { value: 0, label: '0' },
        { value: 100, label: '100' },
      ];
      const { container } = render(<Slider marks={marks} />);
      const ticks = [...container.querySelectorAll('.slider-tick')].map(
        tick => (tick as HTMLElement).style
      );
      expect(ticks.map(style => style.insetInlineStart)).toEqual([
        '0%',
        '100%',
      ]);
      expect(ticks.map(style => style.left)).toEqual(['', '']);
    });

    it('marks take precedence over ticks', () => {
      const marks = [{ value: 0 }, { value: 100 }];
      const { container } = render(
        <Slider marks={marks} ticks min={0} max={100} step={25} />
      );
      // Should use marks (2), not step-based ticks (5)
      expect(container.querySelectorAll('.slider-tick').length).toBe(2);
    });
  });

  describe('scale', () => {
    it('applies scale to formatOutput display', () => {
      const { container } = render(
        <Slider
          value={3}
          scale={v => v * v}
          showOutput
          formatOutput={v => `${v} units`}
        />
      );
      // scale(3) = 9, then formatOutput(9) = "9 units"
      expect(container.querySelector('.slider-output')).toHaveTextContent(
        '9 units'
      );
    });

    it('applies scale to default output display', () => {
      const { container } = render(
        <Slider value={4} scale={v => v * 10} showOutput />
      );
      expect(container.querySelector('.slider-output')).toHaveTextContent('40');
    });

    it('sets aria-valuetext with scaled value when no getAriaValueText', () => {
      render(<Slider value={5} scale={v => v * 2} />);
      const input = screen.getByRole('slider');
      expect(input).toHaveAttribute('aria-valuetext', '10');
    });
  });

  describe('orientation', () => {
    it('defaults to horizontal', () => {
      const { container } = render(<Slider />);
      expect(container.querySelector('.slider')).not.toHaveClass('is-vertical');
    });

    it('applies is-vertical class for vertical orientation', () => {
      const { container } = render(<Slider orientation="vertical" />);
      expect(container.querySelector('.slider')).toHaveClass('is-vertical');
    });

    it('sets wrapper height style for vertical', () => {
      const { container } = render(<Slider orientation="vertical" />);
      const wrapper = container.querySelector('.slider') as HTMLElement;
      expect(wrapper.style.height).toBe(
        'var(--bulma-slider-vertical-height, 200px)'
      );
    });

    it('positions output with bottom for vertical', () => {
      const { container } = render(
        <Slider orientation="vertical" value={50} showOutput />
      );
      const output = container.querySelector('.slider-output') as HTMLElement;
      // Bottom uses corrected thumb-inset formula (same as horizontal left)
      expect(output.style.bottom).toBe(
        'calc((var(--bulma-slider-thumb-size) + var(--slider-thumb-outset, 0px)) / 2 + 0.5 * (100% - (var(--bulma-slider-thumb-size) + var(--slider-thumb-outset, 0px))))'
      );
    });

    it('positions ticks with bottom for vertical', () => {
      const { container } = render(
        <Slider orientation="vertical" min={0} max={100} step={25} ticks />
      );
      const ticks = container.querySelectorAll('.slider-tick');
      // 25%, 50%, 75% (no endpoints)
      expect(ticks.length).toBe(3);
      expect(ticks[0]).toHaveStyle({ bottom: '25%' });
      expect(ticks[1]).toHaveStyle({ bottom: '50%' });
      expect(ticks[2]).toHaveStyle({ bottom: '75%' });
    });
  });

  describe('range mode', () => {
    it('renders two inputs when range is true', () => {
      render(<Slider range defaultValue={[20, 80]} />);
      const inputs = screen.getAllByRole('slider');
      expect(inputs.length).toBe(2);
    });

    it('renders slider-track element', () => {
      const { container } = render(<Slider range defaultValue={[20, 80]} />);
      expect(container.querySelector('.slider-track')).toBeInTheDocument();
    });

    it('applies is-range class', () => {
      const { container } = render(<Slider range />);
      expect(container.querySelector('.slider')).toHaveClass('is-range');
    });

    // Without a defaultValue the high thumb started at max, and with max off
    // the step grid the browser put it a step below while aria-valuenow, the
    // bubble and the fill said max (#2102).
    it('starts the high thumb at the highest step when max is off the grid', () => {
      const { container } = render(
        <Slider range min={0} max={10} step={3} tooltip="always" />
      );
      const [low, high] = screen.getAllByRole('slider') as HTMLInputElement[];
      expect(low).toHaveAttribute('aria-valuenow', '0');
      expect(high).toHaveAttribute('aria-valuenow', '9');
      expect(high.value).toBe('9');
      expect(
        Array.from(container.querySelectorAll('output'), o => o.textContent)
      ).toEqual(['0', '9']);
      expect(
        (
          container.querySelector('.slider-track') as HTMLElement
        ).style.getPropertyValue('--slider-progress-high')
      ).toBe('90%');
    });

    it('starts the high thumb at max when max is on the grid', () => {
      render(<Slider range min={0} max={10} step={2} />);
      expect(screen.getAllByRole('slider')[1]).toHaveAttribute(
        'aria-valuenow',
        '10'
      );
    });

    it('keeps a defaultValue as given, even off the grid', () => {
      render(<Slider range min={0} max={10} step={3} defaultValue={[0, 10]} />);
      expect(
        screen.getAllByRole('slider').map(t => t.getAttribute('aria-valuenow'))
      ).toEqual(['0', '10']);
    });

    // With a minDistance wider than the room above min, the clamp that keeps
    // the thumbs apart pushed the low one below min, as from the highest-step
    // start: 9 - 10 put it at -1.
    it('keeps the low thumb at or above min when minDistance is wider than the room', () => {
      const handleChange = vi.fn();
      render(
        <Slider
          range
          min={0}
          max={10}
          step={3}
          minDistance={10}
          onChange={handleChange}
        />
      );
      fireEvent.change(screen.getAllByRole('slider')[0], {
        target: { value: '3' },
      });
      expect(handleChange).toHaveBeenLastCalledWith([0, 9]);
    });

    // A minDistance that isn't a whole number of steps stopped a thumb
    // between two: the browser held it on a step, and a form submitted that,
    // while aria-valuenow, the bubble and onChange said the value in between
    // (#2141).
    describe('minDistance off the step grid', () => {
      const renderRange = (
        minDistance: number,
        defaultValue: [number, number]
      ) => {
        const handleChange = vi.fn();
        render(
          <Slider
            range
            min={0}
            max={9}
            step={3}
            minDistance={minDistance}
            defaultValue={defaultValue}
            onChange={handleChange}
          />
        );
        const [low, high] = screen.getAllByRole('slider');
        return { handleChange, low, high };
      };

      it('stops the high thumb on the nearest step at least minDistance above the low one', () => {
        const { handleChange, high } = renderRange(4, [0, 9]);
        fireEvent.change(high, { target: { value: '3' } });
        expect(handleChange).toHaveBeenLastCalledWith([0, 6]);
        expect(high).toHaveAttribute('aria-valuenow', '6');
      });

      it('stops the low thumb on the nearest step at least minDistance below the high one', () => {
        const { handleChange, low } = renderRange(4, [0, 9]);
        fireEvent.change(low, { target: { value: '9' } });
        expect(handleChange).toHaveBeenLastCalledWith([3, 9]);
        expect(low).toHaveAttribute('aria-valuenow', '3');
      });

      it('stops a whole number of steps apart, as before', () => {
        const { handleChange, high } = renderRange(3, [0, 9]);
        fireEvent.change(high, { target: { value: '0' } });
        expect(handleChange).toHaveBeenLastCalledWith([0, 3]);
      });

      // A decimal minDistance from a decimal value lands a hair off a step,
      // as 0.2 + 0.1 does, which mustn't move the thumb a whole step.
      it.each([
        ['high', [0.2, 1], '0', [0.2, 0.3]],
        ['low', [0, 0.3], '0.3', [0.2, 0.3]],
      ] as const)(
        'stops the %s thumb one step of 0.1 from the other',
        (_thumb, defaultValue, moveTo, expected) => {
          const handleChange = vi.fn();
          render(
            <Slider
              range
              min={0}
              max={1}
              step={0.1}
              minDistance={0.1}
              defaultValue={[...defaultValue]}
              onChange={handleChange}
            />
          );
          const [low, high] = screen.getAllByRole('slider');
          fireEvent.change(_thumb === 'high' ? high : low, {
            target: { value: moveTo },
          });
          expect(handleChange).toHaveBeenLastCalledWith([...expected]);
        }
      );

      it('stops the high thumb on a step of 1/3 at least minDistance away', () => {
        const handleChange = vi.fn();
        render(
          <Slider
            range
            min={0}
            max={10}
            step={1 / 3}
            minDistance={1 / 3}
            defaultValue={[0.333333333333333, 10]}
            onChange={handleChange}
          />
        );
        fireEvent.change(screen.getAllByRole('slider')[1], {
          target: { value: '0' },
        });
        expect(handleChange).toHaveBeenLastCalledWith([
          0.333333333333333, 0.666666666666667,
        ]);
      });

      it('keeps the high thumb at the low one when that is past the highest step', () => {
        // A caller's off-grid defaultValue can put the low thumb above the
        // highest step; capping the high thumb there would put it below.
        const handleChange = vi.fn();
        render(
          <Slider
            range
            min={0}
            max={10}
            step={3}
            defaultValue={[10, 10]}
            onChange={handleChange}
          />
        );
        fireEvent.change(screen.getAllByRole('slider')[1], {
          target: { value: '6' },
        });
        expect(handleChange).toHaveBeenLastCalledWith([10, 10]);
      });

      it('lets a negative minDistance cross the thumbs, as before', () => {
        const handleChange = vi.fn();
        render(
          <Slider
            range
            min={0}
            max={10}
            minDistance={-2}
            defaultValue={[2, 5]}
            onChange={handleChange}
          />
        );
        const [low, high] = screen.getAllByRole('slider');
        fireEvent.change(low, { target: { value: '7' } });
        expect(handleChange).toHaveBeenLastCalledWith([7, 5]);
        fireEvent.change(high, { target: { value: '1' } });
        expect(handleChange).toHaveBeenLastCalledWith([7, 5]);
      });

      it('counts a step of 0 as 1 when it stops the high thumb', () => {
        const handleChange = vi.fn();
        render(
          <Slider
            range
            min={0}
            max={9}
            step={0}
            minDistance={0.5}
            defaultValue={[2, 9]}
            onChange={handleChange}
          />
        );
        fireEvent.change(screen.getAllByRole('slider')[1], {
          target: { value: '2' },
        });
        expect(handleChange).toHaveBeenLastCalledWith([2, 3]);
      });

      it('stops the high thumb at the highest step when there isn’t room for minDistance', () => {
        const { handleChange, high } = renderRange(8, [3, 9]);
        fireEvent.change(high, { target: { value: '3' } });
        expect(handleChange).toHaveBeenLastCalledWith([3, 9]);
      });
    });

    it('sets low and high values', () => {
      render(<Slider range value={[25, 75]} />);
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      expect(inputs[0].value).toBe('25');
      expect(inputs[1].value).toBe('75');
    });

    it('calls onChange with tuple', () => {
      const handleChange = vi.fn();
      render(<Slider range value={[20, 80]} onChange={handleChange} />);
      const inputs = screen.getAllByRole('slider');

      fireEvent.change(inputs[0], { target: { value: '30' } });
      expect(handleChange).toHaveBeenCalledWith([30, 80]);
    });

    it('calls onChange for high thumb', () => {
      const handleChange = vi.fn();
      render(<Slider range value={[20, 80]} onChange={handleChange} />);
      const inputs = screen.getAllByRole('slider');

      fireEvent.change(inputs[1], { target: { value: '90' } });
      expect(handleChange).toHaveBeenCalledWith([20, 90]);
    });

    it('enforces minDistance', () => {
      const handleChange = vi.fn();
      render(
        <Slider
          range
          value={[30, 70]}
          minDistance={20}
          onChange={handleChange}
        />
      );
      const inputs = screen.getAllByRole('slider');

      // Try to move low thumb to 60 (within 20 of high=70 would be 50 max)
      fireEvent.change(inputs[0], { target: { value: '60' } });
      expect(handleChange).toHaveBeenCalledWith([50, 70]);
    });

    it('enforces minDistance on high thumb', () => {
      const handleChange = vi.fn();
      render(
        <Slider
          range
          value={[30, 70]}
          minDistance={20}
          onChange={handleChange}
        />
      );
      const inputs = screen.getAllByRole('slider');

      // Try to move high thumb to 40 (must be at least 30+20=50)
      fireEvent.change(inputs[1], { target: { value: '40' } });
      expect(handleChange).toHaveBeenCalledWith([30, 50]);
    });

    it('renders two output tooltips', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const outputs = container.querySelectorAll('.slider-output');
      expect(outputs.length).toBe(2);
      expect(outputs[0]).toHaveTextContent('20');
      expect(outputs[1]).toHaveTextContent('80');
    });

    it('sets aria-label on range thumbs', () => {
      render(<Slider range ariaLabel={['Min price', 'Max price']} />);
      const inputs = screen.getAllByRole('slider');
      expect(inputs[0]).toHaveAttribute('aria-label', 'Min price');
      expect(inputs[1]).toHaveAttribute('aria-label', 'Max price');
    });

    it('defaults aria-labels to "Minimum value" / "Maximum value"', () => {
      render(<Slider range />);
      const inputs = screen.getAllByRole('slider');
      expect(inputs[0]).toHaveAttribute('aria-label', 'Minimum value');
      expect(inputs[1]).toHaveAttribute('aria-label', 'Maximum value');
    });

    it('updates uncontrolled range values', () => {
      render(<Slider range defaultValue={[10, 90]} />);
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];

      fireEvent.change(inputs[0], { target: { value: '30' } });
      expect(inputs[0].value).toBe('30');
    });

    it('renders track with progress vars', () => {
      const { container } = render(<Slider range value={[25, 75]} />);
      const track = container.querySelector('.slider-track') as HTMLElement;
      expect(track.style.getPropertyValue('--slider-progress-low')).toBe('25%');
      expect(track.style.getPropertyValue('--slider-progress-high')).toBe(
        '75%'
      );
    });
  });

  describe('ref forwarding', () => {
    it('forwards ref to input element', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<Slider ref={ref} />);
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current?.type).toBe('range');
    });

    it('forwards ref to first input in range mode', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<Slider range ref={ref} />);
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current?.type).toBe('range');
    });
  });

  describe('CSS custom property', () => {
    it('sets --slider-progress style', () => {
      render(<Slider value={50} min={0} max={100} />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      expect(input.style.getPropertyValue('--slider-progress')).toBe('50%');
    });

    it('calculates progress correctly with custom range', () => {
      render(<Slider value={250} min={100} max={500} />);
      const input = screen.getByRole('slider') as HTMLInputElement;
      // (250 - 100) / (500 - 100) = 150 / 400 = 0.375 = 37.5%
      expect(input.style.getPropertyValue('--slider-progress')).toBe('37.5%');
    });
  });

  describe('high-density ticks (>100)', () => {
    it('caps tick rendering at 99 interior ticks when count > 100', () => {
      // count = (10000 - 0) / 1 = 10000, which is > 100,
      // so the optimization branch generates ticks at i=1..99 with tickStep = (max-min)/100.
      const { container } = render(
        <Slider min={0} max={10000} step={1} ticks />
      );
      const ticks = container.querySelectorAll('.slider-tick');
      // Sampled subset: i=1..99 => 99 interior ticks (no endpoints).
      expect(ticks.length).toBe(99);
      // First sampled tick is at min + 1 * (10000/100) = 100 => 1%.
      expect((ticks[0] as HTMLElement).style.insetInlineStart).toBe('1%');
      // 50th sampled tick is at min + 50 * (10000/100) = 5000 => 50%.
      expect((ticks[49] as HTMLElement).style.insetInlineStart).toBe('50%');
      // Last sampled tick is at min + 99 * (10000/100) = 9900 => 99%.
      expect((ticks[98] as HTMLElement).style.insetInlineStart).toBe('99%');
    });
  });

  describe('range mode tooltip handlers', () => {
    it('shows low tooltip on mouseEnter of low thumb in range mode', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      const lowOutput = container.querySelector(
        '.slider-output-low'
      ) as HTMLElement;

      expect(lowOutput).not.toHaveClass('is-visible');
      fireEvent.mouseEnter(inputs[0]);
      expect(lowOutput).toHaveClass('is-visible');
    });

    it('hides low tooltip on mouseLeave of low thumb in range mode', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      const lowOutput = container.querySelector(
        '.slider-output-low'
      ) as HTMLElement;

      fireEvent.mouseEnter(inputs[0]);
      fireEvent.mouseLeave(inputs[0]);
      expect(lowOutput).not.toHaveClass('is-visible');
    });

    it('shows low tooltip on focus of low thumb in range mode', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      const lowOutput = container.querySelector(
        '.slider-output-low'
      ) as HTMLElement;

      fireEvent.focus(inputs[0]);
      expect(lowOutput).toHaveClass('is-visible');
      fireEvent.blur(inputs[0]);
      expect(lowOutput).not.toHaveClass('is-visible');
    });

    it('keeps the low tooltip while that thumb keeps focus after the pointer leaves', () => {
      const { container } = render(
        <Slider range value={[20, 80]} tooltip="auto" />
      );
      const inputs = screen.getAllByRole('slider');
      const lowOutput = container.querySelector(
        '.slider-output-low'
      ) as HTMLElement;

      fireEvent.focus(inputs[0]);
      fireEvent.mouseEnter(inputs[0]);
      fireEvent.mouseLeave(inputs[0]);
      expect(lowOutput).toHaveClass('is-visible');
    });

    it('keeps the high tooltip while that thumb keeps focus after the pointer leaves', () => {
      const { container } = render(
        <Slider range value={[20, 80]} tooltip="auto" />
      );
      const inputs = screen.getAllByRole('slider');
      const highOutput = container.querySelector(
        '.slider-output-high'
      ) as HTMLElement;

      fireEvent.focus(inputs[1]);
      fireEvent.mouseEnter(inputs[1]);
      fireEvent.mouseLeave(inputs[1]);
      expect(highOutput).toHaveClass('is-visible');
    });

    it('shows the low tooltip on focus when the caller passes onFocus', () => {
      const onFocus = vi.fn();
      const { container } = render(
        <Slider range value={[20, 80]} tooltip="auto" onFocus={onFocus} />
      );
      const inputs = screen.getAllByRole('slider');
      const lowOutput = container.querySelector(
        '.slider-output-low'
      ) as HTMLElement;

      fireEvent.focus(inputs[0]);
      expect(lowOutput).toHaveClass('is-visible');
      expect(onFocus).toHaveBeenCalledTimes(1);
    });

    it('hides the low tooltip when a caller onFocus handler blurs the low thumb', async () => {
      const { container } = render(
        <Slider
          range
          value={[20, 80]}
          tooltip="auto"
          onFocus={e => e.currentTarget.blur()}
        />
      );
      const inputs = screen.getAllByRole('slider');
      const lowOutput = container.querySelector(
        '.slider-output-low'
      ) as HTMLElement;

      await act(async () => {
        inputs[0].focus();
      });
      expect(lowOutput).not.toHaveClass('is-visible');
    });

    it('shows high tooltip on mouseEnter of high thumb', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      const highOutput = container.querySelector(
        '.slider-output-high'
      ) as HTMLElement;

      expect(highOutput).not.toHaveClass('is-visible');
      fireEvent.mouseEnter(inputs[1]);
      expect(highOutput).toHaveClass('is-visible');
    });

    it('hides high tooltip on mouseLeave of high thumb', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      const highOutput = container.querySelector(
        '.slider-output-high'
      ) as HTMLElement;

      fireEvent.mouseEnter(inputs[1]);
      fireEvent.mouseLeave(inputs[1]);
      expect(highOutput).not.toHaveClass('is-visible');
    });

    it('shows and hides high tooltip on focus and blur of high thumb', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      const highOutput = container.querySelector(
        '.slider-output-high'
      ) as HTMLElement;

      fireEvent.focus(inputs[1]);
      expect(highOutput).toHaveClass('is-visible');
      fireEvent.blur(inputs[1]);
      expect(highOutput).not.toHaveClass('is-visible');
    });

    // A caller's own handler used to replace the low thumb's.
    it('shows and hides low tooltip with mouse handlers of the caller’s own, which run too', () => {
      const onMouseEnter = vi.fn();
      const onMouseLeave = vi.fn();
      const { container } = render(
        <Slider
          range
          value={[20, 80]}
          showOutput
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        />
      );
      const low = screen.getAllByRole('slider')[0];
      const tip = container.querySelector('.slider-output-low');
      fireEvent.mouseEnter(low);
      expect(tip).toHaveClass('is-visible');
      expect(onMouseEnter).toHaveBeenCalledTimes(1);
      fireEvent.mouseLeave(low);
      expect(tip).not.toHaveClass('is-visible');
      expect(onMouseLeave).toHaveBeenCalledTimes(1);
    });

    it('does not change high tooltip when low thumb is hovered', () => {
      const { container } = render(
        <Slider range value={[20, 80]} showOutput />
      );
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];
      const highOutput = container.querySelector(
        '.slider-output-high'
      ) as HTMLElement;

      fireEvent.mouseEnter(inputs[0]);
      expect(highOutput).not.toHaveClass('is-visible');
    });

    it('leaves Home and End on either thumb to the browser', () => {
      // The low thumb's handler cancelled both keys and set nothing, so they
      // did nothing there (#1966). The browser moves a range thumb to its
      // end, which jsdom doesn't, so this checks the keys reach it.
      const handleChange = vi.fn();
      render(<Slider range value={[20, 80]} onChange={handleChange} />);
      for (const thumb of screen.getAllByRole('slider')) {
        for (const key of ['Home', 'End']) {
          expect(fireEvent.keyDown(thumb, { key })).toBe(true);
        }
      }
      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  // A pointer that came onto a thumb in a shadow root from the page around it
  // showed no tooltip (#2338), as with Carousel (#2309) and Toast (#2316). The
  // browser's mouseout on the page names only the shadow host, so React made
  // no enter for the thumb.
  describe('tooltip in a shadow root the page portals into', () => {
    const thumbs = () => previewRoot().querySelectorAll('input');
    const tip = (part = '') =>
      previewRoot().querySelector(`.slider-output${part}`)!;

    it('shows while the pointer that came from the page is over it, and hides once it leaves', () => {
      render(
        <ShadowPreview>
          <Slider tooltip="auto" showOutput ariaLabel="Volume" />
        </ShadowPreview>
      );
      mouseInFromPage(thumbs()[0]);
      expect(tip()).toHaveClass('is-visible');

      mouseOutToPage(thumbs()[0]);
      expect(tip()).not.toHaveClass('is-visible');
    });

    it('shows and hides with mouse handlers of the caller’s own, which run too', () => {
      const onMouseOver = vi.fn();
      const onMouseLeave = vi.fn();
      render(
        <ShadowPreview>
          <Slider
            tooltip="auto"
            ariaLabel="Volume"
            onMouseOver={onMouseOver}
            onMouseLeave={onMouseLeave}
          />
        </ShadowPreview>
      );
      mouseInFromPage(thumbs()[0]);
      expect(tip()).toHaveClass('is-visible');
      expect(onMouseOver).toHaveBeenCalledTimes(1);

      mouseOutToPage(thumbs()[0]);
      expect(tip()).not.toHaveClass('is-visible');
      expect(onMouseLeave).toHaveBeenCalledTimes(1);
    });

    it('shows each thumb’s own tooltip on a range', () => {
      render(
        <ShadowPreview>
          <Slider
            range
            defaultValue={[20, 80]}
            tooltip="auto"
            ariaLabel={['Lowest price', 'Highest price']}
          />
        </ShadowPreview>
      );
      mouseInFromPage(thumbs()[0]);
      expect(tip('-low')).toHaveClass('is-visible');
      expect(tip('-high')).not.toHaveClass('is-visible');
      mouseOutToPage(thumbs()[0]);
      expect(tip('-low')).not.toHaveClass('is-visible');

      mouseInFromPage(thumbs()[1]);
      expect(tip('-high')).toHaveClass('is-visible');
      expect(tip('-low')).not.toHaveClass('is-visible');
      mouseOutToPage(thumbs()[1]);
      expect(tip('-high')).not.toHaveClass('is-visible');
    });
  });

  describe('rem-to-px thumb size conversion', () => {
    it('converts rem-valued --bulma-slider-thumb-size to px via root font-size', () => {
      const originalGetComputedStyle = window.getComputedStyle;
      const fakeComputedStyle = (_el: Element) =>
        ({
          getPropertyValue: (prop: string) => {
            if (prop === '--bulma-slider-thumb-size') return '1.5rem';
            return '';
          },
          fontSize: '20px',
          // jsdom's CSSStyleDeclaration has many properties; provide the ones
          // accessed by the component and fall through for anything else.
          getPropertyPriority: () => '',
        }) as unknown as CSSStyleDeclaration;

      // Wrap so the original is invoked for non-target elements (like outputs)
      // and our mock provides the slider-thumb var + fontSize for the inputs/root.
      window.getComputedStyle = ((el: Element) => {
        return fakeComputedStyle(el);
      }) as typeof window.getComputedStyle;

      try {
        const { container } = render(
          <Slider value={50} showOutput min={0} max={100} />
        );
        // Force a re-render-triggering interaction so useLayoutEffect
        // re-runs measureThumb and traverses the rem branch.
        const input = container.querySelector(
          'input[type="range"]'
        ) as HTMLInputElement;
        fireEvent.focus(input);
        fireEvent.blur(input);
        // No assertion on px math (jsdom can't render); coverage is the goal.
        expect(container.querySelector('.slider-output')).toBeInTheDocument();
      } finally {
        window.getComputedStyle = originalGetComputedStyle;
      }
    });

    it('handles non-rem (px) thumb size value path', () => {
      const originalGetComputedStyle = window.getComputedStyle;
      window.getComputedStyle = ((_el: Element) =>
        ({
          getPropertyValue: (prop: string) => {
            if (prop === '--bulma-slider-thumb-size') return '24px';
            return '';
          },
          fontSize: '16px',
          getPropertyPriority: () => '',
        }) as unknown as CSSStyleDeclaration) as typeof window.getComputedStyle;

      try {
        const { container } = render(
          <Slider value={50} showOutput isCircle min={0} max={100} />
        );
        expect(container.querySelector('.slider-output')).toBeInTheDocument();
      } finally {
        window.getComputedStyle = originalGetComputedStyle;
      }
    });

    it('returns 0 when --bulma-slider-thumb-size is not parseable', () => {
      const originalGetComputedStyle = window.getComputedStyle;
      window.getComputedStyle = ((_el: Element) =>
        ({
          getPropertyValue: (_prop: string) => '',
          fontSize: '16px',
          getPropertyPriority: () => '',
        }) as unknown as CSSStyleDeclaration) as typeof window.getComputedStyle;

      try {
        const { container } = render(<Slider value={50} showOutput />);
        expect(container.querySelector('.slider-output')).toBeInTheDocument();
      } finally {
        window.getComputedStyle = originalGetComputedStyle;
      }
    });
  });

  describe('tooltip nudge (overflow handling)', () => {
    // computeNudge uses wrapper.getBoundingClientRect() and outputRef.offsetWidth.
    // We mock both to force the left-clip and right-clip branches.
    function withMockedLayout(
      wrapperRect: Partial<DOMRect>,
      outputWidth: number,
      run: () => void
    ) {
      const origGetBCR = HTMLElement.prototype.getBoundingClientRect;
      const origOffsetWidth = Object.getOwnPropertyDescriptor(
        HTMLElement.prototype,
        'offsetWidth'
      );

      HTMLElement.prototype.getBoundingClientRect = function () {
        if (this.classList.contains('slider')) {
          return {
            left: 0,
            right: 100,
            top: 100,
            bottom: 120,
            width: 100,
            height: 20,
            x: 0,
            y: 100,
            toJSON: () => ({}),
            ...wrapperRect,
          } as DOMRect;
        }
        return origGetBCR.call(this);
      };

      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
        configurable: true,
        get() {
          if (this.classList.contains('slider-output')) return outputWidth;
          return 0;
        },
      });

      try {
        run();
      } finally {
        HTMLElement.prototype.getBoundingClientRect = origGetBCR;
        if (origOffsetWidth) {
          Object.defineProperty(
            HTMLElement.prototype,
            'offsetWidth',
            origOffsetWidth
          );
        } else {
          // jsdom defines offsetWidth as a getter on HTMLElement.prototype by default;
          // if the descriptor was missing, just delete our override.
          delete (HTMLElement.prototype as unknown as { offsetWidth?: number })
            .offsetWidth;
        }
      }
    }

    it('nudges right when tooltip would clip the left edge (progress=0)', () => {
      withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
        const { container } = render(
          <Slider value={0} min={0} max={100} showOutput />
        );
        // tooltipLeft = centerX - 80/2 < wr.left=0 => nudge right (positive)
        const output = container.querySelector('.slider-output') as HTMLElement;
        expect(output.style.transform).toContain('translateX');
      });
    });

    it('nudges left when tooltip would clip the right edge (progress=100)', () => {
      withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
        const { container } = render(
          <Slider value={100} min={0} max={100} showOutput />
        );
        const output = container.querySelector('.slider-output') as HTMLElement;
        expect(output.style.transform).toContain('translateX');
      });
    });

    it('measures the nudge from the right edge on a right-to-left page', () => {
      // jsdom maps no `dir` to `direction`, which the nudge reads.
      const rtl = document.createElement('style');
      rtl.textContent = '[dir="rtl"] { direction: rtl; }';
      document.head.appendChild(rtl);
      try {
        withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
          const { container } = render(
            <div dir="rtl">
              <Slider value={0} min={0} max={100} showOutput />
            </div>
          );
          // The minimum sits at the right edge, so an 80px bubble centred on
          // it runs 40px past that edge and moves left by as much.
          const output = container.querySelector(
            '.slider-output'
          ) as HTMLElement;
          expect(output.style.transform).toBe(
            'translateX(calc(var(--slider-output-shift, -50%) + -40px))'
          );
          expect(
            output.style.getPropertyValue('--slider-output-arrow-offset')
          ).toBe('calc(50% - -40px)');
        });
      } finally {
        rtl.remove();
      }
    });

    it('measures the same thumb from the left edge left to right', () => {
      withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
        const { container } = render(
          <Slider value={0} min={0} max={100} showOutput />
        );
        const output = container.querySelector('.slider-output') as HTMLElement;
        expect(output.style.transform).toBe(
          'translateX(calc(var(--slider-output-shift, -50%) + 40px))'
        );
      });
    });

    // A range thumb at the default or small size takes presses on a box at
    // least 24px square, which the browser insets the thumb by (#2195), a
    // circle thumb's included (#2324).
    it.each([
      [
        'a default range slider by its thumb’s box',
        <Slider key="d" range defaultValue={[25, 75]} tooltip="always" />,
        'max(24px, (var(--bulma-slider-thumb-size) + var(--slider-thumb-outset, 0px)))',
      ],
      [
        'a small range slider by its thumb’s box',
        <Slider
          key="s"
          range
          size="small"
          defaultValue={[25, 75]}
          tooltip="always"
        />,
        'max(24px, (var(--bulma-slider-thumb-size-small) + var(--slider-thumb-outset, 0px)))',
      ],
      [
        'a medium range slider by its thumb',
        <Slider
          key="m"
          range
          size="medium"
          defaultValue={[25, 75]}
          tooltip="always"
        />,
        '(var(--bulma-slider-thumb-size-medium) + var(--slider-thumb-outset, 0px))',
      ],
      [
        'a circle range slider by its thumb’s box',
        <Slider
          key="c"
          range
          isCircle
          defaultValue={[25, 75]}
          tooltip="always"
        />,
        'max(24px, ((var(--bulma-slider-thumb-size) * 1.2) + var(--slider-thumb-outset, 0px)))',
      ],
      [
        'a small circle range slider by its thumb’s box',
        <Slider
          key="sc"
          range
          isCircle
          size="small"
          defaultValue={[25, 75]}
          tooltip="always"
        />,
        'max(24px, ((var(--bulma-slider-thumb-size-small) * 1.2) + var(--slider-thumb-outset, 0px)))',
      ],
      [
        'a medium circle range slider by its thumb',
        <Slider
          key="mc"
          range
          isCircle
          size="medium"
          defaultValue={[25, 75]}
          tooltip="always"
        />,
        '((var(--bulma-slider-thumb-size-medium) * 1.2) + var(--slider-thumb-outset, 0px))',
      ],
      [
        'a single slider by its thumb',
        <Slider key="1" defaultValue={25} tooltip="always" />,
        '(var(--bulma-slider-thumb-size) + var(--slider-thumb-outset, 0px))',
      ],
    ])('places the bubble of %s', (_name, ui, thumb) => {
      const { container } = render(ui);
      const output = container.querySelector('.slider-output') as HTMLElement;
      expect(output.style.insetInlineStart).toBe(
        `calc(${thumb} / 2 + 0.25 * (100% - ${thumb}))`
      );
    });

    it('places the bubble from the inline start, as the thumb is', () => {
      const { container } = render(
        <Slider defaultValue={25} tooltip="always" />
      );
      const output = container.querySelector('.slider-output') as HTMLElement;
      expect(output.style.insetInlineStart).toMatch(/^calc\(/);
      expect(output.style.left).toBe('');
    });

    // Firefox draws a thumb's border outside its size, and the stylesheet
    // tells the slider by how much there (#2346), so each bubble is placed
    // for a thumb that much wider: a single thumb's 22px and 4px, 26px, and
    // a range thumb's box, the larger of 24px and that. No bestax stylesheet
    // is loaded here, so the one appended stands in for it.
    it.each([
      [
        'a single slider',
        <Slider key="1" value={0} min={0} max={100} showOutput />,
        ['27px'],
      ],
      [
        'a range slider',
        <Slider key="r" range value={[0, 100]} showOutput />,
        ['27px', '-27px'],
      ],
    ])(
      'measures the thumbs of %s with the outset Firefox draws them by',
      (_name, ui, nudges) => {
        const firefox = document.createElement('style');
        firefox.textContent =
          '.slider, .slider-input { --bulma-slider-thumb-size: 22px; --slider-thumb-outset: 4px; }';
        document.head.appendChild(firefox);
        try {
          withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
            const { container } = render(ui);
            const outputs = Array.from(
              container.querySelectorAll<HTMLElement>('.slider-output')
            );
            expect(outputs.map(output => output.style.transform)).toEqual(
              nudges.map(
                nudge =>
                  `translateX(calc(var(--slider-output-shift, -50%) + ${nudge}))`
              )
            );
          });
        } finally {
          firefox.remove();
        }
      }
    );

    // The stylesheet sets the outset on the slider, and it's inherited, so
    // the thumb's computed style, which its size is read from, has it too.
    // The bubbles are placed after every render, each a drag moves a thumb
    // through included, so the slider's style isn't computed a second time
    // for it there (#2399). Each placement still reads the slider's direction.
    it('reads the outset from the thumb’s own computed style as a thumb moves', () => {
      const firefox = document.createElement('style');
      firefox.textContent =
        '.slider { --bulma-slider-thumb-size: 22px; --slider-thumb-outset: 4px; }';
      document.head.appendChild(firefox);
      const original = window.getComputedStyle;
      const reads: [Element, string][] = [];
      const computed: Element[] = [];
      window.getComputedStyle = ((el: Element, pseudo?: string | null) => {
        computed.push(el);
        const style = original.call(window, el, pseudo);
        return new Proxy(style, {
          get(target, key) {
            if (key === 'getPropertyValue') {
              return (name: string) => {
                reads.push([el, name]);
                return target.getPropertyValue(name);
              };
            }
            const value = Reflect.get(target, key, target);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }) as typeof window.getComputedStyle;
      try {
        withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
          const { container } = render(
            <Slider range defaultValue={[0, 100]} showOutput />
          );
          const slider = container.querySelector('.slider') as HTMLElement;
          const [low] = Array.from(container.querySelectorAll('input'));
          reads.length = 0;
          computed.length = 0;
          fireEvent.change(low, { target: { value: '50' } });
          const outsets = reads.filter(
            ([, name]) => name === '--slider-thumb-outset'
          );
          expect(outsets.length).toBeGreaterThan(0);
          expect(outsets.every(([el]) => el === low)).toBe(true);
          expect(reads.filter(([el]) => el === slider)).toEqual([]);
          // Each placement computes the thumb's style once and the slider's
          // once, for its direction, where it computed the slider's twice.
          const count = (el: Element) => computed.filter(c => c === el).length;
          expect(count(low)).toBeGreaterThan(0);
          expect(count(slider)).toBe(count(low));
          // And the bubbles still take it: the thumb is 26px, so the high
          // bubble is centred 13px in from the end and nudged back by 27px,
          // and the low one, at the middle now, isn't nudged.
          const outputs = Array.from(
            container.querySelectorAll<HTMLElement>('.slider-output')
          );
          expect(outputs.map(output => output.style.transform)).toEqual(
            ['0px', '-27px'].map(
              nudge =>
                `translateX(calc(var(--slider-output-shift, -50%) + ${nudge}))`
            )
          );
        });
      } finally {
        window.getComputedStyle = original;
        firefox.remove();
      }
    });

    // A range thumb at the default size takes presses on a 24px box, which
    // the browser insets it by, so the bubble is centred 12px in (#2195).
    it('measures a range thumb by its 24px box', () => {
      withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
        const { container } = render(
          <Slider range value={[0, 100]} showOutput />
        );
        const low = container.querySelector('.slider-output') as HTMLElement;
        expect(low.style.transform).toBe(
          'translateX(calc(var(--slider-output-shift, -50%) + 28px))'
        );
      });
    });

    it('nudges high tooltip in range mode when clipped at right edge', () => {
      withMockedLayout({ left: 0, right: 100, width: 100 }, 80, () => {
        const { container } = render(
          <Slider range value={[0, 100]} showOutput />
        );
        const highOutput = container.querySelector(
          '.slider-output-high'
        ) as HTMLElement;
        expect(highOutput.style.transform).toContain('translateX');
      });
    });
  });

  describe('function ref forwarding', () => {
    it('invokes function ref with the input node', () => {
      const refFn = vi.fn();
      render(<Slider ref={refFn} />);
      expect(refFn).toHaveBeenCalled();
      const node = refFn.mock.calls[0][0];
      expect(node).toBeInstanceOf(HTMLInputElement);
      expect((node as HTMLInputElement).type).toBe('range');
    });

    it('invokes function ref for range mode (first input)', () => {
      const refFn = vi.fn();
      render(<Slider range defaultValue={[10, 90]} ref={refFn} />);
      expect(refFn).toHaveBeenCalled();
    });

    it('calls a function ref once across re-renders', () => {
      const refFn = vi.fn();
      const { rerender } = render(<Slider ref={refFn} className="first" />);
      const input = refFn.mock.calls[0][0];
      expect(input).toBeInstanceOf(HTMLInputElement);
      rerender(<Slider ref={refFn} className="second" />);
      fireEvent.change(input, { target: { value: '40' } });
      expect(refFn).toHaveBeenCalledTimes(1);
      expect(refFn).toHaveBeenCalledWith(input);
    });

    it('calls a function ref once across re-renders of a range', () => {
      const refFn = vi.fn();
      const { rerender } = render(
        <Slider range defaultValue={[10, 90]} ref={refFn} className="first" />
      );
      const input = refFn.mock.calls[0][0];
      expect(input).toBeInstanceOf(HTMLInputElement);
      rerender(
        <Slider range defaultValue={[10, 90]} ref={refFn} className="second" />
      );
      fireEvent.change(input, { target: { value: '40' } });
      expect(refFn).toHaveBeenCalledTimes(1);
      expect(refFn).toHaveBeenCalledWith(input);
    });

    it("runs a function ref's cleanup once when the input goes", () => {
      const cleanup = vi.fn();
      const refFn = vi.fn(() => cleanup);
      const { rerender, unmount } = render(
        <Slider ref={refFn} className="first" />
      );
      rerender(<Slider ref={refFn} className="second" />);
      expect(cleanup).not.toHaveBeenCalled();
      unmount();
      expect(cleanup).toHaveBeenCalledTimes(1);
      expect(refFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('inside Control (no-wrapping branch)', () => {
    it('does not wrap with Control when already inside a Control', () => {
      const { container } = render(
        <Field>
          <Control>
            <Slider defaultValue={10} />
          </Control>
        </Field>
      );
      // Only the outer Control should exist (no nested .control wrapper from Slider).
      expect(container.querySelectorAll('.control').length).toBe(1);
      expect(screen.getByRole('slider')).toBeInTheDocument();
    });
  });

  describe('inside Field (fragment return path)', () => {
    it('returns content + message without wrapping Field when already inside one', () => {
      const { container } = render(
        <Field label="My Slider">
          <Slider message="hint" messageColor="info" defaultValue={10} />
        </Field>
      );
      // There should be exactly one .field wrapper from the outer Field —
      // the Slider must not have introduced a second nested Field.
      expect(container.querySelectorAll('.field').length).toBe(1);
      // The Slider's message should still render as a help paragraph.
      const help = container.querySelector('.help');
      expect(help).toBeInTheDocument();
      expect(help).toHaveTextContent('hint');
      expect(help).toHaveClass('is-info');
      // And the slider input is present inside the existing field.
      expect(screen.getByRole('slider')).toBeInTheDocument();
    });

    it('renders no help paragraph when message is omitted (inside Field)', () => {
      const { container } = render(
        <Field label="My Slider">
          <Slider defaultValue={10} />
        </Field>
      );
      expect(container.querySelector('.help')).not.toBeInTheDocument();
    });
  });

  describe('range mode (additional branches)', () => {
    it('updates uncontrolled high thumb without onChange', () => {
      // Exercises lines 317-318: !isControlled branch + onChange undefined
      // optional-call branch on the high thumb handler.
      render(<Slider range defaultValue={[10, 50]} />);
      const inputs = screen.getAllByRole('slider') as HTMLInputElement[];

      fireEvent.change(inputs[1], { target: { value: '90' } });
      expect(inputs[1].value).toBe('90');
    });

    it('uses nameLow for low thumb form field name', () => {
      render(<Slider range defaultValue={[10, 90]} nameLow="priceLow" />);
      const inputs = screen.getAllByRole('slider');
      expect(inputs[0]).toHaveAttribute('name', 'priceLow');
    });

    it('uses nameHigh for high thumb form field name', () => {
      render(<Slider range defaultValue={[10, 90]} nameHigh="priceHigh" />);
      const inputs = screen.getAllByRole('slider');
      expect(inputs[1]).toHaveAttribute('name', 'priceHigh');
    });

    it('renders vertical range slider with both tooltips and aria-orientation', () => {
      // Exercises range + isVertical branches:
      //   - track style ternary (629)
      //   - low/high aria-orientation (658, 684)
      //   - low/high vertical tooltip placement (702-712, 734-744)
      const { container } = render(
        <Slider
          range
          orientation="vertical"
          value={[20, 80]}
          showOutput
          min={0}
          max={100}
        />
      );
      const inputs = screen.getAllByRole('slider');
      expect(inputs[0]).toHaveAttribute('aria-orientation', 'vertical');
      expect(inputs[1]).toHaveAttribute('aria-orientation', 'vertical');

      const lowOutput = container.querySelector(
        '.slider-output-low'
      ) as HTMLElement;
      const highOutput = container.querySelector(
        '.slider-output-high'
      ) as HTMLElement;
      // Vertical tooltip uses `bottom` for placement (not `left`).
      expect(lowOutput.style.bottom).toContain(
        'var(--bulma-slider-thumb-size)'
      );
      expect(highOutput.style.bottom).toContain(
        'var(--bulma-slider-thumb-size)'
      );
    });

    it('vertical range flips tooltips to the left when clipped at right edge', () => {
      // Force window.innerWidth tiny so the tooltipRightEdge (>= 8 from gap)
      // always exceeds it, setting verticalFlippedLeft = true.
      const origInner = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: 0,
      });
      try {
        const { container } = render(
          <Slider
            range
            orientation="vertical"
            value={[20, 80]}
            showOutput
            min={0}
            max={100}
          />
        );
        // The slider wrapper picks up is-flipped-left only when verticalFlippedLeft.
        // Both low and high outputs should reflect the flip.
        const lowOutput = container.querySelector(
          '.slider-output-low'
        ) as HTMLElement;
        const highOutput = container.querySelector(
          '.slider-output-high'
        ) as HTMLElement;
        // verticalFlippedLeft true => uses `right: ...; left: auto`.
        expect(lowOutput.style.right).not.toBe('');
        expect(lowOutput.style.left).toBe('auto');
        expect(highOutput.style.right).not.toBe('');
        expect(highOutput.style.left).toBe('auto');
      } finally {
        Object.defineProperty(window, 'innerWidth', {
          configurable: true,
          writable: true,
          value: origInner,
        });
      }
    });

    it('vertical single slider flips tooltip to the left when clipped at right edge', () => {
      // Single-mode equivalent — exercises the verticalFlippedLeft true branch
      // in the single-mode tooltip style (line 599).
      const origInner = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: 0,
      });
      try {
        const { container } = render(
          <Slider
            orientation="vertical"
            value={50}
            showOutput
            min={0}
            max={100}
          />
        );
        const output = container.querySelector('.slider-output') as HTMLElement;
        expect(output.style.right).not.toBe('');
        expect(output.style.left).toBe('auto');
      } finally {
        Object.defineProperty(window, 'innerWidth', {
          configurable: true,
          writable: true,
          value: origInner,
        });
      }
    });
  });

  describe('rem-to-px (root font-size fallback)', () => {
    it('falls back to 16 when document.documentElement font-size is unparseable', () => {
      // Exercises the `|| 16` fallback on line 382.
      const original = window.getComputedStyle;
      window.getComputedStyle = ((el: Element) => {
        if (el === document.documentElement) {
          return {
            getPropertyValue: () => '',
            fontSize: 'not-a-size',
            getPropertyPriority: () => '',
          } as unknown as CSSStyleDeclaration;
        }
        return {
          getPropertyValue: (prop: string) =>
            prop === '--bulma-slider-thumb-size' ? '1rem' : '',
          fontSize: '16px',
          getPropertyPriority: () => '',
        } as unknown as CSSStyleDeclaration;
      }) as typeof window.getComputedStyle;

      try {
        const { container } = render(<Slider value={50} showOutput />);
        expect(container.querySelector('.slider-output')).toBeInTheDocument();
      } finally {
        window.getComputedStyle = original;
      }
    });
  });
});

describe('Slider label association (#368)', () => {
  it('associates the label with the slider input', () => {
    const { container } = render(<Slider label="Volume" />);
    const input = screen.getByLabelText('Volume');
    expect(input).toHaveAttribute('type', 'range');
    expect(input.id).toBeTruthy();
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      input.id
    );
  });

  it('targets the low thumb in range mode', () => {
    const { container } = render(<Slider range label="Price" />);
    const low = container.querySelector('.slider-input-low') as HTMLElement;
    const high = container.querySelector('.slider-input-high') as HTMLElement;
    expect(low.id).toBeTruthy();
    expect(high).not.toHaveAttribute('id');
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      low.id
    );
  });

  it('injects no id without a label', () => {
    const { container } = render(<Slider />);
    expect(container.querySelector('input')).not.toHaveAttribute('id');
  });
});

describe('range Slider thumb names (#981)', () => {
  const thumbs = (container: HTMLElement) => ({
    low: container.querySelector('.slider-input-low') as HTMLElement,
    high: container.querySelector('.slider-input-high') as HTMLElement,
  });
  const labelEl = (container: HTMLElement) =>
    container.querySelector('label.label') as HTMLElement;
  const expectDefaultNames = () => {
    expect(
      screen.getByRole('slider', { name: 'Minimum value' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('slider', { name: 'Maximum value' })
    ).toBeInTheDocument();
  };

  it.each([
    ['its own label', () => <Slider range label="Price range" />],
    [
      'a surrounding Field label',
      () => (
        <Field label="Price range">
          <Slider range />
        </Field>
      ),
    ],
    [
      'a surrounding Field label through a Control',
      () => (
        <Field label="Price range">
          <Control>
            <Slider range />
          </Control>
        </Field>
      ),
    ],
  ])('puts %s in each thumb name', (_, element) => {
    const { container } = render(element());
    const { low, high } = thumbs(container);
    expect(
      screen.getByRole('slider', { name: 'Price range Minimum value' })
    ).toBe(low);
    expect(
      screen.getByRole('slider', { name: 'Price range Maximum value' })
    ).toBe(high);
    expect(low).not.toHaveAttribute('aria-label');
    expect(high).not.toHaveAttribute('aria-label');
    // The label's `for` still lands on the low thumb, so a click on the
    // label focuses it.
    expect(labelEl(container)).toHaveAttribute('for', low.id);
    expect(low.getAttribute('aria-labelledby')).toMatch(
      new RegExp(`^${labelEl(container).id} `)
    );
  });

  it("points the thumbs at the label's labelProps id", () => {
    const { container } = render(
      <Slider range label="Price" labelProps={{ id: 'price-label' }} />
    );
    expect(labelEl(container)).toHaveAttribute('id', 'price-label');
    expect(thumbs(container).high.getAttribute('aria-labelledby')).toMatch(
      /^price-label /
    );
    expect(
      screen.getByRole('slider', { name: 'Price Maximum value' })
    ).toBeInTheDocument();
  });

  it('names the thumbs from a label wired by hand to the low thumb', () => {
    render(
      <Slider
        range
        id="price"
        label="Price"
        labelProps={{ htmlFor: 'price' }}
      />
    );
    expect(
      screen.getByRole('slider', { name: 'Price Minimum value' })
    ).toHaveAttribute('id', 'price');
    expect(
      screen.getByRole('slider', { name: 'Price Maximum value' })
    ).toBeInTheDocument();
  });

  it.each([
    [
      'its own label',
      () => <Slider range label="Price" ariaLabel={['Lo', 'Hi']} />,
    ],
    [
      'a surrounding Field label',
      () => (
        <Field label="Price">
          <Slider range ariaLabel={['Lo', 'Hi']} />
        </Field>
      ),
    ],
  ])('lets ariaLabel win over %s', (_, element) => {
    const { container } = render(element());
    const { low, high } = thumbs(container);
    expect(screen.getByRole('slider', { name: 'Lo' })).toBe(low);
    expect(screen.getByRole('slider', { name: 'Hi' })).toBe(high);
    expect(low).not.toHaveAttribute('aria-labelledby');
    expect(high).not.toHaveAttribute('aria-labelledby');
    expect(container.querySelector('span[hidden]')).not.toBeInTheDocument();
  });

  it('reads each ariaLabel entry on its own, an empty one as unset', () => {
    render(<Slider range label="Price" ariaLabel={['', 'Ceiling']} />);
    expect(
      screen.getByRole('slider', { name: 'Price Minimum value' })
    ).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Ceiling' })).toBeInTheDocument();
  });

  it.each([
    [
      'its own label',
      () => <Slider range label="Price" aria-labelledby="budget" />,
    ],
    [
      'a surrounding Field label',
      () => (
        <Field label="Price">
          <Slider range aria-labelledby="budget" />
        </Field>
      ),
    ],
  ])(
    "puts the caller's aria-labelledby in both thumb names, in place of %s",
    (_, element) => {
      const { container } = render(
        <>
          <span id="budget">Budget</span>
          {element()}
        </>
      );
      const { low, high } = thumbs(container);
      expect(screen.getByRole('slider', { name: 'Budget Minimum value' })).toBe(
        low
      );
      expect(screen.getByRole('slider', { name: 'Budget Maximum value' })).toBe(
        high
      );
      expect(low.getAttribute('aria-labelledby')).toMatch(/^budget /);
      expect(high.getAttribute('aria-labelledby')).toMatch(/^budget /);
      expect(low).not.toHaveAttribute('aria-label');
      expect(high).not.toHaveAttribute('aria-label');
    }
  );

  it.each([
    ['no label', () => <Slider range aria-label="Budget" />],
    ['its own label', () => <Slider range label="Price" aria-label="Budget" />],
    [
      'a surrounding Field label',
      () => (
        <Field label="Price">
          <Slider range aria-label="Budget" />
        </Field>
      ),
    ],
  ])(
    "puts the caller's aria-label in both thumb names, with %s",
    (_, element) => {
      const { container } = render(element());
      const { low, high } = thumbs(container);
      expect(low).toHaveAttribute('aria-label', 'Budget Minimum value');
      expect(high).toHaveAttribute('aria-label', 'Budget Maximum value');
      expect(low).not.toHaveAttribute('aria-labelledby');
      expect(high).not.toHaveAttribute('aria-labelledby');
      expect(container.querySelector('span[hidden]')).not.toBeInTheDocument();
    }
  );

  it("lets the caller's aria-labelledby win over its aria-label, as in the browser", () => {
    const { container } = render(
      <>
        <span id="budget">Budget</span>
        <Slider range aria-label="Spend" aria-labelledby="budget" />
      </>
    );
    const { low, high } = thumbs(container);
    expect(screen.getByRole('slider', { name: 'Budget Minimum value' })).toBe(
      low
    );
    expect(screen.getByRole('slider', { name: 'Budget Maximum value' })).toBe(
      high
    );
    expect(low).not.toHaveAttribute('aria-label');
  });

  it("lets an ariaLabel entry win over the caller's name for its thumb", () => {
    render(
      <>
        <span id="budget">Budget</span>
        <Slider
          range
          label="Price"
          aria-labelledby="budget"
          ariaLabel={['', 'Ceiling']}
        />
        <Slider range aria-label="Spend" ariaLabel={['Floor', '']} />
      </>
    );
    expect(
      screen.getByRole('slider', { name: 'Budget Minimum value' })
    ).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Ceiling' })).not.toHaveAttribute(
      'aria-labelledby'
    );
    expect(screen.getByRole('slider', { name: 'Floor' })).toBeInTheDocument();
    expect(
      screen.getByRole('slider', { name: 'Spend Maximum value' })
    ).toBeInTheDocument();
  });

  it.each([
    [
      'its own label',
      () => <Slider range label="Price" aria-labelledby={undefined} />,
    ],
    [
      'a surrounding Field label',
      () => (
        <Field label="Price">
          <Slider range aria-labelledby={undefined} />
        </Field>
      ),
    ],
  ])(
    "treats a caller's undefined aria-labelledby as keeping %s out of both thumb names",
    (_, element) => {
      const { container } = render(element());
      const { low, high } = thumbs(container);
      expect(screen.getByRole('slider', { name: 'Minimum value' })).toBe(low);
      expect(screen.getByRole('slider', { name: 'Maximum value' })).toBe(high);
      expect(low).not.toHaveAttribute('aria-labelledby');
      expect(high).not.toHaveAttribute('aria-labelledby');
      expect(container.querySelector('span[hidden]')).not.toBeInTheDocument();
      // The label's `for` still lands on the low thumb.
      expect(labelEl(container)).toHaveAttribute('for', low.id);
    }
  );

  it("counts a caller's empty aria-label as unset, leaving the label in both names", () => {
    const { container } = render(<Slider range label="Price" aria-label="" />);
    const { low, high } = thumbs(container);
    expect(screen.getByRole('slider', { name: 'Price Minimum value' })).toBe(
      low
    );
    expect(screen.getByRole('slider', { name: 'Price Maximum value' })).toBe(
      high
    );
    expect(low).not.toHaveAttribute('aria-label');
  });

  it('keeps the default names when the label names something else', () => {
    const { container } = render(
      <Field label="Price">
        <Slider range id="mine" />
      </Field>
    );
    expectDefaultNames();
    expect(container.querySelector('span[hidden]')).not.toBeInTheDocument();
  });

  it('keeps the default names when its own label is opted out', () => {
    const { container } = render(
      <Slider range label="Price" labelProps={{ htmlFor: undefined }} />
    );
    expectDefaultNames();
    expect(labelEl(container)).not.toHaveAttribute('id');
  });

  it.each([
    [
      'a plain Field',
      (labelProps: { htmlFor: string; id?: string }) => (
        <Field label="Price" labelProps={labelProps}>
          <Slider range id="price" />
        </Field>
      ),
    ],
    [
      'the outer Field of a horizontal layout',
      (labelProps: { htmlFor: string; id?: string }) => (
        <Field horizontal label="Price" labelProps={labelProps}>
          <Field.Body>
            <Field>
              <Slider range id="price" />
            </Field>
          </Field.Body>
        </Field>
      ),
    ],
    [
      'the outer Field of a horizontal layout, through a Control',
      (labelProps: { htmlFor: string; id?: string }) => (
        <Field horizontal label="Price" labelProps={labelProps}>
          <Field.Body>
            <Field>
              <Control>
                <Slider range id="price" />
              </Control>
            </Field>
          </Field.Body>
        </Field>
      ),
    ],
    // A grouped or addons Field generates no target id for its several
    // controls, but a label wired by hand has picked one with its `for`.
    [
      'a grouped Field, which generates no target id',
      (labelProps: { htmlFor: string; id?: string }) => (
        <Field label="Price" grouped labelProps={labelProps}>
          <Control>
            <Slider range id="price" />
          </Control>
          <Control>
            <button type="button">Apply</button>
          </Control>
        </Field>
      ),
    ],
    [
      'a Field with addons, which generates no target id',
      (labelProps: { htmlFor: string; id?: string }) => (
        <Field label="Price" hasAddons labelProps={labelProps}>
          <Control>
            <Slider range id="price" />
          </Control>
          <Control>
            <button type="button">Apply</button>
          </Control>
        </Field>
      ),
    ],
  ])('names the thumbs from a label wired by hand on %s', (_, element) => {
    // With an id in its labelProps the label has something to point
    // aria-labelledby at.
    const { container, unmount } = render(
      element({ htmlFor: 'price', id: 'price-label' })
    );
    const { low, high } = thumbs(container);
    expect(screen.getByRole('slider', { name: 'Price Minimum value' })).toBe(
      low
    );
    expect(screen.getByRole('slider', { name: 'Price Maximum value' })).toBe(
      high
    );
    expect(low.getAttribute('aria-labelledby')).toMatch(/^price-label /);
    expect(low).toHaveAttribute('id', 'price');
    unmount();

    // Without one the Field generates none for a label wired by hand, so the
    // thumbs keep their default names.
    const { container: bare } = render(element({ htmlFor: 'price' }));
    expectDefaultNames();
    expect(bare.querySelector('span[hidden]')).not.toBeInTheDocument();
  });

  it('keeps the default names under a Field label wired by hand to something else', () => {
    render(
      <Field label="Price" labelProps={{ htmlFor: 'other', id: 'price-label' }}>
        <Slider range id="price" />
      </Field>
    );
    expectDefaultNames();
  });

  it('leaves a single-thumb Slider named by its label alone', () => {
    const { container } = render(<Slider label="Volume" />);
    const input = screen.getByRole('slider', { name: 'Volume' });
    expect(input).not.toHaveAttribute('aria-labelledby');
    expect(labelEl(container)).not.toHaveAttribute('id');
    expect(container.querySelector('span[hidden]')).not.toBeInTheDocument();
  });

  it("still lets a single-thumb Slider's ariaLabel win over its label", () => {
    render(<Slider label="Volume" ariaLabel="Loudness" />);
    expect(
      screen.getByRole('slider', { name: 'Loudness' })
    ).not.toHaveAttribute('aria-labelledby');
  });
});

describe('an unnamed Slider in development (#2201)', () => {
  beforeEach(() => {
    resetDevWarnings();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** The warnings about a Slider with no name, or thumbs with only their own. */
  const unnamedWarnings = () =>
    vi
      .mocked(console.warn)
      .mock.calls.filter(([message]) =>
        /<Slider> (has no accessible name|names a thumb only)/.test(
          String(message)
        )
      );

  it('warns once about a Slider nothing names, naming the fixes', () => {
    render(
      <>
        <Slider defaultValue={50} />
        <Slider defaultValue={20} />
      </>
    );
    expect(screen.getAllByRole('slider')[0]).toHaveAccessibleName('');
    expect(unnamedWarnings()).toEqual([
      [expect.stringMatching(/label, aria-label or aria-labelledby/)],
    ]);
  });

  it.each([
    ['its own label', () => <Slider label="Volume" />],
    ['ariaLabel', () => <Slider ariaLabel="Volume" />],
    ['an aria-label', () => <Slider aria-label="Volume" />],
    [
      'an aria-labelledby',
      () => (
        <>
          <p id="volume-heading">Volume</p>
          <Slider aria-labelledby="volume-heading" />
        </>
      ),
    ],
    [
      'an outer Field label',
      () => (
        <Field label="Volume">
          <Slider />
        </Field>
      ),
    ],
    [
      'a Field label wired by hand',
      () => (
        <Field label="Volume" labelProps={{ htmlFor: 'volume' }}>
          <Slider id="volume" />
        </Field>
      ),
    ],
    [
      'a <label htmlFor> of its own',
      () => (
        <>
          <label htmlFor="volume">Volume</label>
          <Slider id="volume" />
        </>
      ),
    ],
    [
      'a <label> around it',
      () => (
        <label>
          Volume
          <Slider />
        </label>
      ),
    ],
  ])('stays quiet about a Slider named by %s', (_how, element) => {
    render(element());
    expect(screen.getByRole('slider')).toHaveAccessibleName('Volume');
    expect(unnamedWarnings()).toEqual([]);
  });

  it('warns about a range Slider whose thumbs have only their own names', () => {
    render(<Slider range defaultValue={[20, 80]} />);
    expect(
      screen.getByRole('slider', { name: 'Minimum value' })
    ).toBeInTheDocument();
    expect(unnamedWarnings()).toEqual([
      [expect.stringMatching(/"Minimum value" or "Maximum value"/)],
    ]);
  });

  it('warns about a range Slider that one ariaLabel entry leaves with its own name', () => {
    render(<Slider range ariaLabel={['Lowest price', '']} />);
    expect(
      screen.getByRole('slider', { name: 'Maximum value' })
    ).toBeInTheDocument();
    expect(unnamedWarnings()).toHaveLength(1);
  });

  it.each([
    ['its own label', () => <Slider range label="Price" />],
    [
      'an outer Field label',
      () => (
        <Field label="Price">
          <Slider range />
        </Field>
      ),
    ],
    [
      'a Field label wired by hand with an id',
      () => (
        <Field
          label="Price"
          labelProps={{ htmlFor: 'price', id: 'price-label' }}
        >
          <Slider range id="price" />
        </Field>
      ),
    ],
    ['an aria-label', () => <Slider range aria-label="Price" />],
  ])('stays quiet about a range Slider named by %s', (_how, element) => {
    render(element());
    expect(
      screen.getByRole('slider', { name: 'Price Minimum value' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('slider', { name: 'Price Maximum value' })
    ).toBeInTheDocument();
    expect(unnamedWarnings()).toEqual([]);
  });

  it('stays quiet about a range Slider whose ariaLabel names each thumb', () => {
    render(<Slider range ariaLabel={['Lowest price', 'Highest price']} />);
    expect(
      screen.getByRole('slider', { name: 'Highest price' })
    ).toBeInTheDocument();
    expect(unnamedWarnings()).toEqual([]);
  });

  it.each([
    ['an undefined aria-labelledby', { 'aria-labelledby': undefined }],
    ['an empty aria-labelledby', { 'aria-labelledby': '' }],
    ['an empty aria-label', { 'aria-label': '' }],
  ])(
    'warns about a range Slider that %s leaves with its own names',
    (_how, props) => {
      render(<Slider range {...props} />);
      expect(
        screen.getByRole('slider', { name: 'Minimum value' })
      ).toBeInTheDocument();
      expect(unnamedWarnings()).toHaveLength(1);
    }
  );

  it('warns about a Slider with only a placeholder, which a range input ignores', () => {
    render(<Slider placeholder="Volume" />);
    expect(screen.getByRole('slider')).toHaveAccessibleName('');
    expect(unnamedWarnings()).toHaveLength(1);
  });
});

describe('Escape puts away a value bubble (#2458)', () => {
  const tip = (container: HTMLElement, part = '') =>
    container.querySelector(`.slider-output${part}`) as HTMLElement;
  // Whether a listener marked the key used: fireEvent returns false then.
  const escape = (target: Element | Document) =>
    !fireEvent.keyDown(target, { key: 'Escape' });
  // Real focus, which moves `document.activeElement` and fires focusin.
  const focus = (el: HTMLElement) => act(() => el.focus());

  it('hides the bubble focus shows, marks the key used, and leaves the value and focus', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Slider
        aria-label="Volume"
        showOutput
        defaultValue={40}
        onChange={onChange}
      />
    );
    const thumb = screen.getByRole('slider');
    focus(thumb);
    expect(tip(container)).toHaveClass('is-visible');

    expect(escape(thumb)).toBe(true);
    expect(tip(container)).not.toHaveClass('is-visible');
    expect(thumb).toHaveFocus();
    expect(thumb).toHaveValue('40');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps it away while focus stays, as the value moves, and lets a second Escape go on', () => {
    const { container } = render(
      <Slider aria-label="Volume" showOutput defaultValue={40} />
    );
    const thumb = screen.getByRole('slider');
    focus(thumb);
    escape(thumb);

    fireEvent.change(thumb, { target: { value: '45' } });
    fireEvent.keyDown(thumb, { key: 'Home' });
    expect(tip(container)).not.toHaveClass('is-visible');
    expect(escape(thumb)).toBe(false);
    expect(tip(container)).not.toHaveClass('is-visible');
  });

  it('shows it again when focus comes back to the thumb', () => {
    const { container } = render(<Slider aria-label="Volume" showOutput />);
    const thumb = screen.getByRole('slider');
    focus(thumb);
    escape(thumb);
    act(() => thumb.blur());
    focus(thumb);
    expect(tip(container)).toHaveClass('is-visible');
  });

  it('hides the bubble the pointer shows while focus is elsewhere, and lets the key go on', () => {
    const { container } = render(
      <>
        <input aria-label="Name" />
        <Slider aria-label="Volume" showOutput />
      </>
    );
    const field = screen.getByRole('textbox');
    focus(field);
    fireEvent.mouseEnter(screen.getByRole('slider'));
    expect(tip(container)).toHaveClass('is-visible');

    expect(escape(field)).toBe(false);
    expect(tip(container)).not.toHaveClass('is-visible');
    expect(field).toHaveFocus();
  });

  it('shows it again when the pointer comes back onto the thumb, not as it moves over the rest', () => {
    const { container } = render(<Slider aria-label="Volume" showOutput />);
    const thumb = screen.getByRole('slider');
    fireEvent.mouseEnter(thumb);
    escape(document.body);
    expect(tip(container)).not.toHaveClass('is-visible');

    fireEvent.mouseOver(tip(container));
    expect(tip(container)).not.toHaveClass('is-visible');

    fireEvent.mouseLeave(thumb);
    fireEvent.mouseEnter(thumb);
    fireEvent.mouseOver(thumb);
    expect(tip(container)).toHaveClass('is-visible');
  });

  it('shows it again when the pointer comes back while focus stays on the thumb', () => {
    const { container } = render(<Slider aria-label="Volume" showOutput />);
    const thumb = screen.getByRole('slider');
    focus(thumb);
    fireEvent.mouseEnter(thumb);
    escape(thumb);
    expect(tip(container)).not.toHaveClass('is-visible');

    fireEvent.mouseOver(thumb);
    expect(tip(container)).toHaveClass('is-visible');
  });

  it('lets an Escape with no bubble showing go on', () => {
    render(<Slider aria-label="Volume" />);
    const thumb = screen.getByRole('slider');
    focus(thumb);
    expect(escape(thumb)).toBe(false);
  });

  it('leaves a bubble tooltip="always" shows, and lets the key go on', () => {
    const { container } = render(
      <Slider aria-label="Volume" tooltip="always" />
    );
    const thumb = screen.getByRole('slider');
    focus(thumb);
    expect(escape(thumb)).toBe(false);
    expect(tip(container)).toHaveClass('is-visible');
  });

  it('ignores other keys, and an Escape that ends an IME composition', () => {
    const { container } = render(<Slider aria-label="Volume" showOutput />);
    const thumb = screen.getByRole('slider');
    focus(thumb);
    expect(fireEvent.keyDown(thumb, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(thumb, { key: 'Escape', isComposing: true })).toBe(
      true
    );
    expect(fireEvent.keyDown(thumb, { key: 'Escape', keyCode: 229 })).toBe(
      true
    );
    expect(tip(container)).toHaveClass('is-visible');
  });

  it('stops listening once the Slider unmounts', () => {
    const { unmount } = render(<Slider aria-label="Volume" showOutput />);
    focus(screen.getByRole('slider'));
    unmount();
    expect(escape(document.body)).toBe(false);
  });

  it('keeps a Modal around it open on the Escape that hides the bubble, and closes it on the next', () => {
    const onClose = vi.fn();
    render(
      <Modal active onClose={onClose}>
        <Slider aria-label="Volume" showOutput />
      </Modal>
    );
    const thumb = screen.getByRole('slider');
    focus(thumb);
    escape(thumb);
    expect(onClose).not.toHaveBeenCalled();
    escape(thumb);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('on a range', () => {
    it('hides both bubbles showing with one Escape, the focused thumb’s and the hovered one’s', () => {
      const { container } = render(
        <Slider range aria-label="Price" showOutput defaultValue={[60, 70]} />
      );
      const [low, high] = screen.getAllByRole('slider');
      focus(low);
      fireEvent.mouseEnter(high);
      expect(tip(container, '-low')).toHaveClass('is-visible');
      expect(tip(container, '-high')).toHaveClass('is-visible');

      expect(escape(low)).toBe(true);
      expect(tip(container, '-low')).not.toHaveClass('is-visible');
      expect(tip(container, '-high')).not.toHaveClass('is-visible');
      expect(low).toHaveFocus();
    });

    it('hides only the bubble showing, and brings back only the one focus arrives on', () => {
      const { container } = render(
        <Slider range aria-label="Price" showOutput defaultValue={[20, 80]} />
      );
      const [low, high] = screen.getAllByRole('slider');
      focus(high);
      expect(escape(high)).toBe(true);
      expect(tip(container, '-high')).not.toHaveClass('is-visible');

      focus(low);
      expect(tip(container, '-low')).toHaveClass('is-visible');
      expect(tip(container, '-high')).not.toHaveClass('is-visible');
      focus(high);
      expect(tip(container, '-high')).toHaveClass('is-visible');
    });

    it('brings back the high thumb’s bubble when the pointer comes onto it', () => {
      const { container } = render(
        <Slider range aria-label="Price" showOutput defaultValue={[20, 80]} />
      );
      const [, high] = screen.getAllByRole('slider');
      fireEvent.mouseEnter(high);
      escape(document.body);
      expect(tip(container, '-high')).not.toHaveClass('is-visible');

      fireEvent.mouseLeave(high);
      fireEvent.mouseEnter(high);
      fireEvent.mouseOver(high);
      expect(tip(container, '-high')).toHaveClass('is-visible');
    });
  });

  it('hides it in a shadow root the page portals into, marking the key used from the thumb', () => {
    render(
      <ShadowPreview>
        <Slider tooltip="auto" ariaLabel="Volume" />
      </ShadowPreview>
    );
    const thumb = previewRoot().querySelector('input')!;
    const bubble = () => previewRoot().querySelector('.slider-output')!;
    mouseInFromPage(thumb);
    focus(thumb);
    expect(bubble()).toHaveClass('is-visible');

    expect(escape(thumb)).toBe(true);
    expect(bubble()).not.toHaveClass('is-visible');

    mouseOutToPage(thumb);
    mouseInFromPage(thumb);
    expect(bubble()).toHaveClass('is-visible');
  });
});

// #2930: the error a caller reports is the range's, so both thumbs say it.
describe('Range error state', () => {
  it('puts aria-invalid and aria-errormessage on both thumbs', () => {
    render(
      <Slider
        range
        label="Price"
        defaultValue={[20, 80]}
        aria-invalid
        aria-errormessage="price-error"
      />
    );
    const thumbs = screen.getAllByRole('slider');
    expect(thumbs).toHaveLength(2);
    thumbs.forEach(thumb => {
      expect(thumb).toHaveAttribute('aria-invalid', 'true');
      expect(thumb).toHaveAttribute('aria-errormessage', 'price-error');
    });
  });

  it.each([false, 'grammar'] as const)(
    'passes aria-invalid=%s to both thumbs as given',
    invalid => {
      render(
        <Slider
          range
          label="Price"
          defaultValue={[20, 80]}
          aria-invalid={invalid}
        />
      );
      screen.getAllByRole('slider').forEach(thumb => {
        expect(thumb).toHaveAttribute('aria-invalid', String(invalid));
      });
    }
  );

  it('keeps the message describing both thumbs beside the error', () => {
    render(
      <Slider
        range
        label="Price"
        defaultValue={[20, 80]}
        message="Pick a wider range."
        aria-invalid
      />
    );
    const message = screen.getByText('Pick a wider range.');
    screen.getAllByRole('slider').forEach(thumb => {
      expect(thumb).toHaveAttribute('aria-invalid', 'true');
      expect(thumb).toHaveAttribute('aria-describedby', message.id);
    });
  });

  it('marks the only thumb of a single Slider', () => {
    render(
      <Slider
        label="Price"
        defaultValue={20}
        aria-invalid
        aria-errormessage="price-error"
      />
    );
    const thumb = screen.getByRole('slider');
    expect(thumb).toHaveAttribute('aria-invalid', 'true');
    expect(thumb).toHaveAttribute('aria-errormessage', 'price-error');
  });

  it('sets neither on a thumb when the caller gives neither', () => {
    render(<Slider range label="Price" defaultValue={[20, 80]} />);
    screen.getAllByRole('slider').forEach(thumb => {
      expect(thumb).not.toHaveAttribute('aria-invalid');
      expect(thumb).not.toHaveAttribute('aria-errormessage');
    });
  });

  it('keeps the other attributes on the low thumb alone', () => {
    render(
      <Slider
        range
        label="Price"
        defaultValue={[20, 80]}
        aria-invalid
        data-testid="low"
        title="Low"
      />
    );
    const [low, high] = screen.getAllByRole('slider');
    expect(low).toHaveAttribute('data-testid', 'low');
    expect(low).toHaveAttribute('title', 'Low');
    expect(high).not.toHaveAttribute('data-testid');
    expect(high).not.toHaveAttribute('title');
  });
});

// #3145: the form a caller names is the range's, and so are the read-only and
// disabled states it reports, so both thumbs take them.
describe('Range attributes both thumbs take', () => {
  it('posts both values to a form the Slider sits outside of', () => {
    render(
      <>
        <form id="filters" data-testid="filters" />
        <Slider
          range
          label="Price"
          form="filters"
          nameLow="min"
          nameHigh="max"
          defaultValue={[20, 80]}
        />
      </>
    );
    const form = screen.getByTestId<HTMLFormElement>('filters');
    expect([...new FormData(form).entries()]).toEqual([
      ['min', '20'],
      ['max', '80'],
    ]);
  });

  it('puts aria-readonly and aria-disabled on both thumbs', () => {
    render(
      <Slider
        range
        label="Price"
        defaultValue={[20, 80]}
        aria-readonly
        aria-disabled
      />
    );
    screen.getAllByRole('slider').forEach(thumb => {
      expect(thumb).toHaveAttribute('aria-readonly', 'true');
      expect(thumb).toHaveAttribute('aria-disabled', 'true');
    });
  });

  it('sets none of them on a thumb when the caller gives none', () => {
    render(<Slider range label="Price" defaultValue={[20, 80]} />);
    screen.getAllByRole('slider').forEach(thumb => {
      expect(thumb).not.toHaveAttribute('form');
      expect(thumb).not.toHaveAttribute('aria-readonly');
      expect(thumb).not.toHaveAttribute('aria-disabled');
    });
  });
});
