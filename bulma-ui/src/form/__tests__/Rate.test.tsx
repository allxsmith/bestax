import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Rate, RateIconProps } from '../Rate';
import { Field } from '../Field';
import { Control } from '../Control';
import { ConfigProvider } from '../../helpers/Config';
import { LocaleProvider } from '../../helpers/LocaleProvider';
import {
  ShadowPreview,
  mouseInFromPage,
  mouseOutToPage,
  previewRoot,
} from '../../__tests__/shadowPreview';

/**
 * Helper: stub `getBoundingClientRect` on every `.rate-item` span so
 * precision-mode click/move handlers can compute a deterministic
 * `relativeX = (clientX - rect.left) / rect.width`.
 */
/**
 * Helper: stub each star's rect where the browser draws it. The stars run
 * left to right by index, or right to left in a right-to-left direction, which
 * `direction` stands for here, as the page's or a wrapper's `dir` sets it.
 * Rate's `rtl` prop renders the stars in reverse and its style reverses them
 * back, so it doesn't change where a star is drawn. The index is the end of
 * the star's id.
 */
function stubRectsInDrawnOrder(
  container: HTMLElement,
  direction: 'ltr' | 'rtl',
  width = 20
) {
  const items = container.querySelectorAll<HTMLSpanElement>('.rate-item');
  items.forEach(item => {
    const index = Number(item.id.split('-').pop());
    const slot = direction === 'rtl' ? items.length - 1 - index : index;
    item.getBoundingClientRect = () =>
      ({
        left: slot * width,
        top: 0,
        right: slot * width + width,
        bottom: 24,
        width,
        height: 24,
        x: slot * width,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
  });
}

/** Lays every element out in `direction`, as getComputedStyle reads it. */
function layOutIn(direction: 'ltr' | 'rtl') {
  const real = window.getComputedStyle;
  return vi
    .spyOn(window, 'getComputedStyle')
    .mockImplementation(
      (el, pseudo) =>
        ({ ...real(el, pseudo), direction }) as CSSStyleDeclaration
    );
}

function stubRectsOnRateItems(container: HTMLElement, width = 20) {
  const items = container.querySelectorAll<HTMLSpanElement>('.rate-item');
  items.forEach((item, idx) => {
    item.getBoundingClientRect = () =>
      ({
        left: idx * width,
        top: 0,
        right: idx * width + width,
        bottom: 24,
        width,
        height: 24,
        x: idx * width,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
  });
}

describe('Rate', () => {
  describe('Rendering', () => {
    it('renders 5 stars by default', () => {
      render(<Rate />);
      const stars = screen.getAllByRole('radio');
      expect(stars).toHaveLength(5);
    });

    it('renders with default value', () => {
      render(<Rate defaultValue={3} />);
      expect(screen.getByRole('radio', { name: '3 stars' })).toBeChecked();
    });

    it('renders with controlled value', () => {
      render(<Rate value={4} onChange={() => {}} />);
      expect(screen.getByRole('radio', { name: '4 stars' })).toBeChecked();
    });

    it('applies custom className', () => {
      const { container } = render(<Rate className="custom-class" />);
      expect(container.querySelector('.rate')).toHaveClass('custom-class');
    });

    it('applies rate class', () => {
      const { container } = render(<Rate />);
      expect(container.querySelector('.rate')).toHaveClass('rate');
    });

    it('renders custom max number of icons', () => {
      render(<Rate max={10} />);
      const stars = screen.getAllByRole('radio');
      expect(stars).toHaveLength(10);
    });
  });

  describe('Value Changes', () => {
    it('calls onChange when star is clicked', async () => {
      const handleChange = vi.fn();
      render(<Rate value={0} onChange={handleChange} />);

      const stars = screen.getAllByRole('radio');
      await userEvent.click(stars[2]); // Click 3rd star

      expect(handleChange).toHaveBeenCalledWith(3);
    });

    it('allows deselecting by clicking same value', async () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} />);

      const stars = screen.getAllByRole('radio');
      await userEvent.click(stars[2]); // Click 3rd star (current value)

      expect(handleChange).toHaveBeenCalledWith(0);
    });

    it('updates uncontrolled value internally', async () => {
      render(<Rate defaultValue={0} />);

      const stars = screen.getAllByRole('radio');
      await userEvent.click(stars[3]); // Click 4th star

      expect(stars[3]).toBeChecked();
    });

    it('follows value while it is given, and its own state, as it last held it, once it goes', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(
        <Rate defaultValue={1} onChange={handleChange} />
      );
      const stars = () => screen.getAllByRole('radio');
      await userEvent.click(stars()[2]);
      expect(stars()[2]).toBeChecked();

      rerender(<Rate value={4} onChange={handleChange} />);
      expect(stars()[3]).toBeChecked();
      // Held by the caller, so a click or a key only reports.
      await userEvent.click(stars()[1]);
      expect(handleChange).toHaveBeenLastCalledWith(2);
      fireEvent.keyDown(stars()[3], { key: 'ArrowRight' });
      expect(handleChange).toHaveBeenLastCalledWith(5);
      expect(stars()[3]).toBeChecked();

      rerender(<Rate onChange={handleChange} />);
      expect(stars()[2]).toBeChecked();
    });

    it('highlights all stars up to selected value', () => {
      render(<Rate defaultValue={3} />);

      const stars = screen.getAllByRole('radio');
      expect(stars[0]).toHaveClass('is-active');
      expect(stars[1]).toHaveClass('is-active');
      expect(stars[2]).toHaveClass('is-active');
      expect(stars[3]).not.toHaveClass('is-active');
      expect(stars[4]).not.toHaveClass('is-active');
    });
  });

  describe('Hover Behavior', () => {
    it('applies hover class on mouse enter', () => {
      render(<Rate defaultValue={0} />);

      const stars = screen.getAllByRole('radio');
      fireEvent.mouseEnter(stars[2]);

      expect(stars[0]).toHaveClass('is-hovered');
      expect(stars[1]).toHaveClass('is-hovered');
      expect(stars[2]).toHaveClass('is-hovered');
    });

    it('removes hover class on mouse leave', () => {
      render(<Rate defaultValue={0} />);

      const stars = screen.getAllByRole('radio');
      fireEvent.mouseEnter(stars[2]);
      fireEvent.mouseLeave(stars[2]);

      expect(stars[0]).not.toHaveClass('is-hovered');
      expect(stars[1]).not.toHaveClass('is-hovered');
      expect(stars[2]).not.toHaveClass('is-hovered');
    });

    // A pointer that came onto a star in a shadow root from the page around
    // it previewed nothing (#2339), as with Carousel (#2309) and Toast
    // (#2316). The browser's mouseout on the page names only the shadow host,
    // so React made no enter for the star.
    it('previews up to a star the pointer came onto from the page around its shadow root, until it leaves', () => {
      render(
        <ShadowPreview>
          <Rate defaultValue={0} />
        </ShadowPreview>
      );
      const stars = () => previewRoot().querySelectorAll('.rate-item');
      const hovered = () => previewRoot().querySelectorAll('.is-hovered');
      mouseInFromPage(stars()[2]);
      expect(hovered()).toHaveLength(3);
      expect(stars()[2]).toHaveClass('is-hovered');

      // On to the star before it, inside the root.
      fireEvent.mouseOut(stars()[2], { relatedTarget: stars()[1] });
      fireEvent.mouseOver(stars()[1], { relatedTarget: stars()[2] });
      expect(hovered()).toHaveLength(2);

      mouseOutToPage(stars()[1]);
      expect(hovered()).toHaveLength(0);
    });
  });

  describe('Sizes', () => {
    it('applies small size class', () => {
      const { container } = render(<Rate size="small" />);
      expect(container.querySelector('.rate')).toHaveClass('is-small');
    });

    it('applies medium size class', () => {
      const { container } = render(<Rate size="medium" />);
      expect(container.querySelector('.rate')).toHaveClass('is-medium');
    });

    it('applies large size class', () => {
      const { container } = render(<Rate size="large" />);
      expect(container.querySelector('.rate')).toHaveClass('is-large');
    });
  });

  describe('Score Display', () => {
    it('shows score when showScore is true', () => {
      render(<Rate defaultValue={4} showScore />);
      expect(screen.getByText('4')).toBeInTheDocument();
    });

    it('does not show score by default', () => {
      render(<Rate defaultValue={4} />);
      expect(screen.queryByText('4')).not.toBeInTheDocument();
    });

    it('updates score on value change', async () => {
      render(<Rate defaultValue={2} showScore />);

      expect(screen.getByText('2')).toBeInTheDocument();

      const stars = screen.getAllByRole('radio');
      await userEvent.click(stars[4]);

      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });

  describe('Text Display', () => {
    it('shows text when showText is true and texts provided', () => {
      const texts = ['Poor', 'Fair', 'Average', 'Good', 'Excellent'];
      render(<Rate defaultValue={3} showText texts={texts} />);
      expect(screen.getByText('Average')).toBeInTheDocument();
    });

    it('does not show text by default', () => {
      const texts = ['Poor', 'Fair', 'Average', 'Good', 'Excellent'];
      render(<Rate defaultValue={3} texts={texts} />);
      expect(screen.queryByText('Average')).not.toBeInTheDocument();
    });

    it('updates text on value change', async () => {
      const texts = ['Poor', 'Fair', 'Average', 'Good', 'Excellent'];
      render(<Rate defaultValue={1} showText texts={texts} />);

      expect(screen.getByText('Poor')).toBeInTheDocument();

      const stars = screen.getAllByRole('radio');
      await userEvent.click(stars[4]);

      expect(screen.getByText('Excellent')).toBeInTheDocument();
    });
  });

  describe('Disabled State', () => {
    it('applies is-disabled class when disabled', () => {
      const { container } = render(<Rate disabled />);
      expect(container.querySelector('.rate')).toHaveClass('is-disabled');
    });

    it('does not call onChange when disabled', async () => {
      const handleChange = vi.fn();
      render(<Rate disabled onChange={handleChange} />);

      const stars = screen.getAllByRole('radio');
      await userEvent.click(stars[2]);

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('does not respond to hover when disabled', () => {
      render(<Rate disabled defaultValue={0} />);

      const stars = screen.getAllByRole('radio');
      fireEvent.mouseEnter(stars[2]);

      expect(stars[2]).not.toHaveClass('is-hovered');
    });

    it('sets tabIndex to -1 when disabled', () => {
      render(<Rate disabled />);
      const container = screen.getByRole('radiogroup');
      expect(container).toHaveAttribute('tabindex', '-1');
    });

    it('tells assistive tech the group and every star are disabled', () => {
      render(<Rate disabled defaultValue={3} />);
      const group = screen.getByRole('radiogroup', { name: 'Rating' });
      expect(group).toHaveAttribute('aria-disabled', 'true');
      const stars = screen.getAllByRole('radio');
      expect(stars).toHaveLength(5);
      for (const star of stars) {
        expect(star).toHaveAttribute('aria-disabled', 'true');
      }
      expect(screen.getByRole('radio', { name: '3 stars' })).toBeChecked();
    });

    it('sets no aria-disabled on a Rate that works', () => {
      render(<Rate defaultValue={3} />);
      expect(screen.getByRole('radiogroup')).not.toHaveAttribute(
        'aria-disabled'
      );
      for (const star of screen.getAllByRole('radio')) {
        expect(star).not.toHaveAttribute('aria-disabled');
      }
    });
  });

  describe('Spaced Variant', () => {
    it('applies is-spaced class when spaced is true', () => {
      const { container } = render(<Rate spaced />);
      expect(container.querySelector('.rate')).toHaveClass('is-spaced');
    });
  });

  describe('RTL Variant', () => {
    it('applies is-rtl class when rtl is true', () => {
      const { container } = render(<Rate rtl />);
      expect(container.querySelector('.rate')).toHaveClass('is-rtl');
    });
  });

  describe('Keyboard Navigation', () => {
    it('increases value on ArrowRight', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowRight' });

      expect(handleChange).toHaveBeenCalledWith(4);
    });

    it('increases value on ArrowUp', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowUp' });

      expect(handleChange).toHaveBeenCalledWith(4);
    });

    it('decreases value on ArrowLeft', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowLeft' });

      expect(handleChange).toHaveBeenCalledWith(2);
    });

    it('decreases value on ArrowDown', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowDown' });

      expect(handleChange).toHaveBeenCalledWith(2);
    });

    it('sets value to 0 on Home', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'Home' });

      expect(handleChange).toHaveBeenCalledWith(0);
    });

    it('sets value to max on End', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} max={5} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'End' });

      expect(handleChange).toHaveBeenCalledWith(5);
    });

    it('respects max boundary on ArrowRight', () => {
      const handleChange = vi.fn();
      render(<Rate value={5} max={5} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowRight' });

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('respects min boundary on ArrowLeft', () => {
      const handleChange = vi.fn();
      render(<Rate value={0} onChange={handleChange} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowLeft' });

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('does not respond to keyboard when disabled', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} disabled />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowRight' });

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('non-arrow/Home/End keys are no-op (covers else-if false branch)', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} />);
      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'PageDown' });
      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe('Hidden form input', () => {
    it('renders hidden input with name and value', () => {
      const { container } = render(<Rate name="rating" value={4} />);
      const hidden = container.querySelector(
        'input[type="hidden"]'
      ) as HTMLInputElement;
      expect(hidden).toBeInTheDocument();
      expect(hidden.name).toBe('rating');
      expect(hidden.value).toBe('4');
    });
  });

  describe('Accessibility', () => {
    it('has radiogroup role on container', () => {
      render(<Rate />);
      expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    });

    it('has aria-label on container', () => {
      render(<Rate />);
      expect(screen.getByRole('radiogroup')).toHaveAttribute(
        'aria-label',
        'Rating'
      );
    });

    it('puts no aria-value attributes on the radiogroup, which does not allow them', () => {
      render(<Rate value={3.5} onChange={() => {}} precision={0.5} />);
      const group = screen.getByRole('radiogroup');
      expect(group).not.toHaveAttribute('aria-valuenow');
      expect(group).not.toHaveAttribute('aria-valuemin');
      expect(group).not.toHaveAttribute('aria-valuemax');
      expect(group).not.toHaveAttribute('aria-valuetext');
    });

    it('points the group at the checked star with aria-activedescendant', () => {
      render(<Rate defaultValue={3} />);
      const group = screen.getByRole('radiogroup');
      const checked = screen.getByRole('radio', { name: '3 stars' });
      expect(checked.id).toBeTruthy();
      expect(group).toHaveAttribute('aria-activedescendant', checked.id);
    });

    it('follows the value with aria-activedescendant as the keys change it', () => {
      render(<Rate defaultValue={3} />);
      const group = screen.getByRole('radiogroup');
      fireEvent.keyDown(group, { key: 'ArrowRight' });
      expect(group).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('radio', { name: '4 stars' }).id
      );
    });

    it('leaves aria-activedescendant off with no value', () => {
      render(<Rate />);
      expect(screen.getByRole('radiogroup')).not.toHaveAttribute(
        'aria-activedescendant'
      );
      screen
        .getAllByRole('radio')
        .forEach(star => expect(star).not.toBeChecked());
    });

    it('checks the last star for a value above max, so the reference resolves', () => {
      render(<Rate value={7} max={5} onChange={() => {}} />);
      const last = screen.getByRole('radio', { name: '5 stars' });
      expect(last).toBeChecked();
      expect(screen.getByRole('radiogroup')).toHaveAttribute(
        'aria-activedescendant',
        last.id
      );
    });

    it('gives each Rate its own star ids', () => {
      render(
        <>
          <Rate defaultValue={1} />
          <Rate defaultValue={1} />
        </>
      );
      const [a, b] = screen.getAllByRole('radio', { name: '1 star' });
      expect(a.id).not.toBe(b.id);
    });

    it('each star has radio role', () => {
      render(<Rate />);
      const stars = screen.getAllByRole('radio');
      expect(stars).toHaveLength(5);
    });

    it('each star has aria-label', () => {
      render(<Rate />);
      expect(screen.getByRole('radio', { name: '1 star' })).toBeInTheDocument();
      expect(
        screen.getByRole('radio', { name: '2 stars' })
      ).toBeInTheDocument();
    });

    it('stars have aria-checked based on value', () => {
      render(<Rate defaultValue={3} />);
      const stars = screen.getAllByRole('radio');

      expect(stars[2]).toHaveAttribute('aria-checked', 'true');
      expect(stars[0]).toHaveAttribute('aria-checked', 'false');
    });
  });

  describe('Ref Forwarding', () => {
    it('forwards ref to container element', () => {
      const ref = React.createRef<HTMLDivElement>();
      render(<Rate ref={ref} />);
      expect(ref.current).toBeInstanceOf(HTMLDivElement);
    });

    it('can focus container via ref', () => {
      const ref = React.createRef<HTMLDivElement>();
      render(<Rate ref={ref} />);
      ref.current?.focus();
      expect(document.activeElement).toBe(ref.current);
    });
  });

  describe('Custom Icons', () => {
    it('renders custom icons when customIcon is provided', () => {
      render(
        <Rate
          defaultValue={3}
          customIcon={({ isActive }) => (
            <span data-testid="custom-icon">{isActive ? '★' : '☆'}</span>
          )}
        />
      );

      const icons = screen.getAllByTestId('custom-icon');
      expect(icons).toHaveLength(5);
    });

    it('passes correct props to custom icon', () => {
      const customIcon = vi.fn(() => <span>icon</span>);
      render(<Rate defaultValue={2} customIcon={customIcon} />);

      // Check that customIcon was called with correct props
      expect(customIcon).toHaveBeenCalledTimes(5);
      expect(customIcon).toHaveBeenCalledWith(
        expect.objectContaining({
          index: 0,
          isActive: true,
          value: 2,
          fillPercent: 100,
        })
      );
    });

    it('customIcon takes priority over iconName', () => {
      const customIcon = vi.fn(() => <span data-testid="custom">custom</span>);
      render(
        <Rate
          defaultValue={2}
          customIcon={customIcon}
          iconName="star"
          iconLibrary="fa"
        />
      );

      expect(screen.getAllByTestId('custom')).toHaveLength(5);
      // Icon component should not be rendered
      expect(screen.queryByLabelText('icon')).not.toBeInTheDocument();
    });
  });

  describe('Color Support', () => {
    it('applies is-{color} class for each color', () => {
      const colors = [
        'primary',
        'link',
        'info',
        'success',
        'warning',
        'danger',
      ] as const;

      colors.forEach(color => {
        const { container, unmount } = render(<Rate color={color} />);
        expect(container.querySelector('.rate')).toHaveClass(`is-${color}`);
        unmount();
      });
    });

    it('does not apply color class when prop omitted', () => {
      const { container } = render(<Rate />);
      const element = container.querySelector('.rate') as HTMLElement;
      expect(element.className).not.toMatch(
        /is-(primary|link|info|success|warning|danger)/
      );
    });

    it('combines color with other classes', () => {
      const { container } = render(
        <Rate color="danger" size="large" disabled />
      );
      expect(container.querySelector('.rate')).toHaveClass('is-danger');
      expect(container.querySelector('.rate')).toHaveClass('is-large');
      expect(container.querySelector('.rate')).toHaveClass('is-disabled');
    });
  });

  describe('Icon Library', () => {
    it('renders Icon component when iconName provided', () => {
      const { container } = render(
        <Rate
          defaultValue={2}
          iconName="star"
          iconLibrary="fa"
          iconVariant="solid"
        />
      );
      // Icon renders a <span class="icon"> with <i> inside
      const iconSpans = container.querySelectorAll('.icon');
      expect(iconSpans.length).toBeGreaterThan(0);
    });

    it('renders default SVG when no iconName', () => {
      const { container } = render(<Rate defaultValue={2} />);
      const svgs = container.querySelectorAll('svg');
      expect(svgs.length).toBe(5);
    });

    it('passes library, variant, and features to Icon', () => {
      const { container } = render(
        <Rate
          defaultValue={1}
          iconName="star"
          iconLibrary="mdi"
          iconFeatures="mdi-24px"
        />
      );
      const iElement = container.querySelector('i.mdi');
      expect(iElement).toBeInTheDocument();
    });
  });

  describe('Precision', () => {
    it('keyboard arrows step by precision', () => {
      const handleChange = vi.fn();
      render(<Rate value={3} onChange={handleChange} precision={0.5} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'ArrowRight' });

      expect(handleChange).toHaveBeenCalledWith(3.5);
    });

    it('a fractional value checks the star it falls in and names it by the value', () => {
      render(<Rate value={3.5} onChange={() => {}} precision={0.5} />);
      const checked = screen.getByRole('radio', { checked: true });
      expect(checked).toHaveAccessibleName('3.5 stars');
      expect(screen.getAllByRole('radio')[3]).toBe(checked);
      // The other stars keep their whole-number names.
      expect(screen.getByRole('radio', { name: '3 stars' })).not.toBeChecked();
      expect(
        screen.getByRole('radio', { name: '5 stars' })
      ).toBeInTheDocument();
    });

    it('names a fractional value without floating-point noise', () => {
      render(<Rate value={0.1 + 0.2} onChange={() => {}} precision={0.1} />);
      expect(screen.getByRole('radio', { checked: true })).toHaveAccessibleName(
        '0.3 stars'
      );
    });

    it.each([
      ['a hair over', 4.004],
      ['a hair under', 3.996],
    ])(
      "checks a value %s a whole number on that number's star, so no two stars share a name",
      (_where, value) => {
        render(<Rate value={value} onChange={() => {}} />);
        const names = screen
          .getAllByRole('radio')
          .map(star => star.getAttribute('aria-label'));
        expect(new Set(names).size).toBe(5);
        const four = screen.getByRole('radio', { name: '4 stars' });
        expect(four).toBeChecked();
        expect(
          screen.getByRole('radio', { name: '5 stars' })
        ).not.toBeChecked();
        expect(screen.getByRole('radiogroup')).toHaveAttribute(
          'aria-activedescendant',
          four.id
        );
      }
    );

    it('checks and names the star a fractional value falls in at whole precision too', () => {
      render(<Rate value={4.3} disabled />);
      expect(screen.getByRole('radio', { checked: true })).toHaveAccessibleName(
        '4.3 stars'
      );
    });

    it('score shows decimal format for fractional values', () => {
      render(
        <Rate value={3.5} onChange={() => {}} precision={0.5} showScore />
      );
      expect(screen.getByText('3.5')).toBeInTheDocument();
    });

    it('partial fill applied for fractional icon', () => {
      const { container } = render(<Rate defaultValue={3.5} precision={0.5} />);
      // The 4th star (index 3) should have a partial fill SVG with a clipPath
      const clipPaths = container.querySelectorAll('clipPath');
      expect(clipPaths.length).toBeGreaterThan(0);
    });

    it('marks the filled part of a partly filled star, so the stylesheet draws it as a filled star', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Rate defaultValue={3.5} precision={0.5} />
        </ConfigProvider>
      );
      const fill = container.querySelector('path.bestax-rate-star-fill');
      // The one in the 4th star, clipped to its half, over its empty outline.
      expect(container.querySelectorAll('.bestax-rate-star-fill')).toHaveLength(
        1
      );
      expect(fill).toHaveAttribute('clip-path');
    });

    it('clips each Rate’s partly filled star with a clip of its own', () => {
      const { container } = render(
        <>
          <Rate defaultValue={3.2} precision={0.1} aria-label="First" />
          <Rate defaultValue={3.8} precision={0.1} aria-label="Second" />
        </>
      );
      const clips = Array.from(container.querySelectorAll('clipPath'));
      expect(new Set(clips.map(clip => clip.id)).size).toBe(clips.length);
      // Only characters a `url(#…)` reference keeps as they are, whatever
      // form React's useId takes.
      for (const clip of clips) expect(clip.id).toMatch(/^[\w-]+$/);
      // Each clipped path points at a clip inside its own star.
      for (const path of Array.from(
        container.querySelectorAll('path[clip-path]')
      )) {
        const svg = path.closest('svg')!;
        const id = path.getAttribute('clip-path')!.slice(5, -1);
        expect(svg.querySelector(`clipPath[id="${id}"]`)).not.toBeNull();
      }
    });

    it('Home key works with precision', () => {
      const handleChange = vi.fn();
      render(<Rate value={3.5} onChange={handleChange} precision={0.5} />);

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'Home' });

      expect(handleChange).toHaveBeenCalledWith(0);
    });

    it('End key works with precision', () => {
      const handleChange = vi.fn();
      render(
        <Rate value={3.5} onChange={handleChange} precision={0.5} max={5} />
      );

      const container = screen.getByRole('radiogroup');
      fireEvent.keyDown(container, { key: 'End' });

      expect(handleChange).toHaveBeenCalledWith(5);
    });
  });

  describe('Custom Text', () => {
    it('renders customText', () => {
      render(<Rate defaultValue={4} customText="(128 reviews)" />);
      expect(screen.getByText('(128 reviews)')).toBeInTheDocument();
    });

    it('renders customText alongside showScore', () => {
      render(<Rate defaultValue={4} showScore customText="(128 reviews)" />);
      expect(screen.getByText('4')).toBeInTheDocument();
      expect(screen.getByText('(128 reviews)')).toBeInTheDocument();
    });
  });

  describe('Interactive Feedback', () => {
    it('text shows "+" suffix for fractional hover values', () => {
      const texts = ['Bad', 'Poor', 'Normal', 'Good', 'Super'];
      render(<Rate defaultValue={0} precision={0.5} showText texts={texts} />);

      const stars = screen.getAllByRole('radio');
      // Hover over 3rd star to trigger hoverValue of 3
      fireEvent.mouseEnter(stars[2]);

      // With precision=1 behavior on mouseEnter (whole number hover), text should be "Normal"
      expect(screen.getByText('Normal')).toBeInTheDocument();
    });

    it('text updates on hover', () => {
      const texts = ['Bad', 'Poor', 'Normal', 'Good', 'Super'];
      render(<Rate defaultValue={0} showText texts={texts} />);

      const stars = screen.getAllByRole('radio');
      fireEvent.mouseEnter(stars[4]);

      expect(screen.getByText('Super')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles value of 0', () => {
      render(<Rate defaultValue={0} />);
      const stars = screen.getAllByRole('radio');
      stars.forEach(star => {
        expect(star).not.toHaveClass('is-active');
      });
    });

    it('handles max value', () => {
      render(<Rate defaultValue={5} max={5} />);
      const stars = screen.getAllByRole('radio');
      stars.forEach(star => {
        expect(star).toHaveClass('is-active');
      });
    });

    it('handles value greater than max', () => {
      render(<Rate defaultValue={10} max={5} />);
      const stars = screen.getAllByRole('radio');
      stars.forEach(star => {
        expect(star).toHaveClass('is-active');
      });
    });

    it('handles single star (max=1)', () => {
      render(<Rate max={1} />);
      const stars = screen.getAllByRole('radio');
      expect(stars).toHaveLength(1);
    });

    it('handles texts array shorter than max', () => {
      const texts = ['Low', 'High'];
      render(<Rate defaultValue={5} showText texts={texts} max={5} />);
      // Should not crash, just not show text for values outside array
      const container = screen.getByRole('radiogroup');
      expect(container).toBeInTheDocument();
    });
  });

  describe('Precision Click & Hover (fractional)', () => {
    it('clicks at left half of an icon and snaps to half value (precision=0.5)', () => {
      const handleChange = vi.fn();
      const { container } = render(
        <Rate value={0} precision={0.5} onChange={handleChange} />
      );
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      // 3rd star (index 2): rect.left = 40, width = 20.
      // clientX = 45 -> relativeX = 0.25 -> rawValue = 2.25 -> snapped to 2.5
      fireEvent.click(stars[2], { clientX: 45 });

      expect(handleChange).toHaveBeenCalledWith(2.5);
    });

    it('clicks at right portion of an icon and snaps to whole value (precision=0.5)', () => {
      const handleChange = vi.fn();
      const { container } = render(
        <Rate value={0} precision={0.5} onChange={handleChange} />
      );
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      // 1st star (index 0): rect.left = 0, width = 20. clientX = 18
      // relativeX = 0.9 -> rawValue = 0.9 -> snapped to 1.0
      fireEvent.click(stars[0], { clientX: 18 });

      expect(handleChange).toHaveBeenCalledWith(1);
    });

    // A star's fraction is read from the side it fills from: its left edge
    // left to right, and its right edge right to left, as the page's or a
    // wrapper's `dir` lays the stars out. The `rtl` prop doesn't change where
    // a star is drawn, so it doesn't change which side that is (#1825).
    it.each([
      // The 4th star, drawn 60 to 80, clicked 4 in from its left: 3.2 -> 3.
      ['left to right', 'ltr', false, 64, 3],
      ['left to right, with the rtl prop', 'ltr', true, 64, 3],
      // The 4th star, drawn 20 to 40 as the stars run from the right, clicked
      // 4 in from its right: 3.2 -> 3.
      ['right to left', 'rtl', false, 36, 3],
      ['right to left, with the rtl prop', 'rtl', true, 36, 3],
    ] as const)(
      'reads a click’s fraction from the side the star fills from, %s',
      (_label, direction, rtl, clientX, expected) => {
        const spy = layOutIn(direction);
        try {
          const handleChange = vi.fn();
          const { container } = render(
            <Rate value={0} precision={0.5} rtl={rtl} onChange={handleChange} />
          );
          stubRectsInDrawnOrder(container, direction);
          const fourth = container.querySelector<HTMLElement>(
            '[aria-label="4 stars"]'
          )!;
          fireEvent.click(fourth, { clientX });
          expect(handleChange).toHaveBeenCalledWith(expected);
        } finally {
          spy.mockRestore();
        }
      }
    );

    it('precision click clamps to minimum precision step', () => {
      const handleChange = vi.fn();
      const { container } = render(
        <Rate value={0} precision={0.5} onChange={handleChange} />
      );
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      // 1st star (index 0): clientX = 0 -> relativeX = 0 -> rawValue = 0
      // -> snapped to 0 -> clamped up to precision (0.5)
      fireEvent.click(stars[0], { clientX: 0 });

      expect(handleChange).toHaveBeenCalledWith(0.5);
    });

    it('precision click does nothing when disabled', () => {
      const handleChange = vi.fn();
      const { container } = render(
        <Rate value={0} precision={0.5} disabled onChange={handleChange} />
      );
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      fireEvent.click(stars[2], { clientX: 45 });

      expect(handleChange).not.toHaveBeenCalled();
    });

    it('precision hover refines the partial fill on mouse move', () => {
      const { container } = render(<Rate value={0} precision={0.5} />);
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      // mouseEnter sets hoverValue = iconIndex + 1 (whole). Then mouseMove
      // refines based on clientX: index 1, clientX = 25 ->
      // rect.left = 20, width = 20 -> relativeX = 0.25 -> rawValue = 1.25
      // -> snapped to 1.5
      fireEvent.mouseEnter(stars[1]);
      fireEvent.mouseMove(stars[1], { clientX: 25 });

      // Hover changes no checked state (that follows currentValue), so to
      // verify hover-driven precision we check the partial-fill clipPath,
      // which is driven by displayValue and updates when hoverValue is set.
      const clipPaths = container.querySelectorAll('clipPath rect');
      // At hoverValue=1.5, icon index 1 has fillPercent=50, so a partial
      // SVG with a clip rect of width 12 should be present.
      const widths = Array.from(clipPaths).map(r => r.getAttribute('width'));
      expect(widths).toContain('12');
    });

    // The pointer moving off a star's icon onto the star, or back, is no
    // new star, so it keeps the fraction the move set.
    it('keeps a hover’s fraction while the pointer moves within the star', () => {
      const { container } = render(<Rate value={0} precision={0.5} />);
      stubRectsOnRateItems(container);
      const stars = screen.getAllByRole('radio');
      // Index 1, clientX 25 -> 1.25, snapped to 1.5: half the second star.
      fireEvent.mouseEnter(stars[1]);
      fireEvent.mouseMove(stars[1], { clientX: 25 });
      const widths = () =>
        Array.from(container.querySelectorAll('clipPath rect')).map(r =>
          r.getAttribute('width')
        );
      expect(widths()).toContain('12');

      fireEvent.mouseOver(stars[1].querySelector('svg')!, {
        relatedTarget: stars[1],
      });
      expect(widths()).toContain('12');
    });

    it.each([
      // The 4th star, drawn 60 to 80, 4 in from its left: 3.2 -> 3.
      ['left to right, with the rtl prop', 'ltr', true, 64],
      // The 4th star, drawn 20 to 40, 4 in from its right: 3.2 -> 3.
      ['right to left', 'rtl', false, 36],
    ] as const)(
      'reads a hover’s fraction from the side the star fills from, %s',
      (_label, direction, rtl, clientX) => {
        const spy = layOutIn(direction);
        try {
          const { container } = render(
            <Rate value={0} precision={0.5} rtl={rtl} />
          );
          stubRectsInDrawnOrder(container, direction);
          const fourth = container.querySelector<HTMLElement>(
            '[aria-label="4 stars"]'
          )!;
          fireEvent.mouseEnter(fourth);
          fireEvent.mouseMove(fourth, { clientX });
          // Three whole stars under the pointer's value, and no fourth.
          expect(
            container.querySelectorAll('.rate-item.is-hovered')
          ).toHaveLength(3);
        } finally {
          spy.mockRestore();
        }
      }
    );

    // A right-to-left page mirrors this star so it fills from its right. That
    // is a `:dir(rtl)` rule, which jsdom doesn't match, so Rate.styles.test.tsx
    // holds the rule and this test the class it selects.
    it('marks the built-in half star, the one a right-to-left page mirrors', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Rate defaultValue={3.5} precision={0.5} />
        </ConfigProvider>
      );
      expect(
        container.querySelectorAll('svg.bestax-rate-star-partial')
      ).toHaveLength(1);
    });

    it('precision hover is a no-op when disabled', () => {
      const { container } = render(<Rate value={0} precision={0.5} disabled />);
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      fireEvent.mouseMove(stars[2], { clientX: 45 });

      // Disabled => hoverValue stays null => no partial fill clip rects
      expect(container.querySelectorAll('clipPath rect').length).toBe(0);
    });

    it('updates uncontrolled value via precision click (line 302 path)', () => {
      const { container } = render(<Rate defaultValue={0} precision={0.5} />);
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      // Index 2, clientX 45 -> snapped to 2.5
      fireEvent.click(stars[2], { clientX: 45 });

      expect(screen.getByRole('radio', { checked: true })).toHaveAccessibleName(
        '2.5 stars'
      );
    });

    it('keyboard step in uncontrolled precision mode updates internal value', () => {
      // Hits the `if (!isControlled) setInternalValue(newValue)` branch
      // inside handleKeyDown (line 302 region).
      render(<Rate defaultValue={2} precision={0.5} />);

      const radiogroup = screen.getByRole('radiogroup');
      fireEvent.keyDown(radiogroup, { key: 'ArrowRight' });

      expect(screen.getByRole('radio', { checked: true })).toHaveAccessibleName(
        '2.5 stars'
      );
    });
  });

  describe('Fractional hover text suffix', () => {
    it('appends "+" to text when precision<1 and hoverValue is fractional', () => {
      const texts = ['Bad', 'Poor', 'Normal', 'Good', 'Super'];
      const { container } = render(
        <Rate defaultValue={0} precision={0.5} showText texts={texts} />
      );
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      // Set hover to a fractional value: index 2, clientX 45 -> 2.5
      fireEvent.mouseEnter(stars[2]);
      fireEvent.mouseMove(stars[2], { clientX: 45 });

      // Math.ceil(2.5) - 1 = 2 -> texts[2] = "Normal"; with fractional
      // hover and precision<1 the text becomes "Normal+".
      expect(screen.getByText('Normal+')).toBeInTheDocument();
    });
  });

  describe('Custom Icon partial fill', () => {
    it('passes fillPercent to customIcon when value is fractional', () => {
      const customIcon = vi.fn((_props: RateIconProps) => (
        <span data-testid="ci">x</span>
      ));
      render(
        <Rate
          value={2.5}
          precision={0.5}
          onChange={() => {}}
          customIcon={customIcon}
        />
      );

      // Icon at index 2 should be the partial one with fillPercent ~50.
      const partialCall = customIcon.mock.calls.find(
        ([props]) =>
          props.index === 2 && props.fillPercent > 0 && props.fillPercent < 100
      );
      expect(partialCall).toBeDefined();
      const props = partialCall![0];
      expect(props.fillPercent).toBe(50);
      expect(props.isActive).toBe(true);
      expect(props.value).toBe(2.5);
    });

    it('marks customIcon as hovered when hoverValue passes its index (partial path)', () => {
      const customIcon = vi.fn((_props: RateIconProps) => (
        <span data-testid="ci">x</span>
      ));
      const { container } = render(
        <Rate defaultValue={0} precision={0.5} customIcon={customIcon} />
      );
      stubRectsOnRateItems(container);

      const stars = screen.getAllByRole('radio');
      // Hover sets a fractional hoverValue 2.5; partial branch executes for
      // the icon at index 2 with fillPercent=50.
      fireEvent.mouseEnter(stars[2]);
      fireEvent.mouseMove(stars[2], { clientX: 45 });

      const partialCalls = customIcon.mock.calls.filter(
        ([props]) => props.fillPercent > 0 && props.fillPercent < 100
      );
      expect(partialCalls.length).toBeGreaterThan(0);
    });
  });

  describe('Icon-name partial fill', () => {
    it('renders layered icon-name partial when value is fractional', () => {
      const { container } = render(
        <Rate
          value={2.5}
          precision={0.5}
          onChange={() => {}}
          iconName="star"
          iconLibrary="fa"
          iconVariant="solid"
        />
      );

      const partial = container.querySelector('.rate-icon-partial');
      expect(partial).toBeInTheDocument();
      // CSS variable is set via inline style
      expect(partial).toHaveStyle({ '--rate-fill-percent': '50%' });
      // Background and foreground icon layers exist
      expect(container.querySelector('.rate-icon-bg')).toBeInTheDocument();
      expect(container.querySelector('.rate-icon-fg')).toBeInTheDocument();
    });
  });

  describe('Inside Field + Control wrappers', () => {
    it('renders fragment (no extra Field/Control) when already inside both', () => {
      // This wraps Rate inside both Field and Control so insideField and
      // insideControl are true, exercising the bare-fragment return path.
      const { container } = render(
        <Field label="Rating">
          <Control>
            <Rate defaultValue={2} message="help text" messageColor="info" />
          </Control>
        </Field>
      );

      // Only one Field and one Control wrapper should exist.
      expect(container.querySelectorAll('.field')).toHaveLength(1);
      expect(container.querySelectorAll('.control')).toHaveLength(1);
      // Rate still rendered.
      expect(screen.getByRole('radiogroup')).toBeInTheDocument();
      // message rendered as a help element via the fragment branch.
      expect(screen.getByText('help text')).toBeInTheDocument();
    });
  });
});

describe('Rate group label association (#494)', () => {
  it('names the radiogroup from the label and drops the fallback aria-label', () => {
    const { container } = render(<Rate label="Quality" />);
    const group = screen.getByRole('radiogroup', { name: 'Quality' });
    const fieldLabel = container.querySelector('label.label') as HTMLElement;
    expect(fieldLabel.id).toBeTruthy();
    expect(group).toHaveAttribute('aria-labelledby', fieldLabel.id);
    expect(group).not.toHaveAttribute('aria-label');
    expect(fieldLabel).not.toHaveAttribute('for');
  });

  it('uses a user-supplied labelProps.id as the target', () => {
    render(<Rate label="Quality" labelProps={{ id: 'quality-label' }} />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute(
      'aria-labelledby',
      'quality-label'
    );
  });

  it('strips a caller labelProps.htmlFor from the group label', () => {
    const { container } = render(
      <Rate label="Quality" labelProps={{ htmlFor: 'some-control' }} />
    );
    expect(container.querySelector('label.label')).not.toHaveAttribute('for');
  });

  it('keeps the "Rating" fallback aria-label when unlabeled', () => {
    render(<Rate />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute(
      'aria-label',
      'Rating'
    );
  });

  it("takes the outer Field's label in place of its own and the fallback (#939)", () => {
    const { container } = render(
      <Field label="Outer">
        <Rate label="Dropped" />
      </Field>
    );
    expect(container.querySelectorAll('label').length).toBe(1);
    const group = screen.getByRole('radiogroup', { name: 'Outer' });
    expect(group).not.toHaveAttribute('aria-label');
  });
});

describe('Rate labels (#1993)', () => {
  // The names were written into Rate in English, so an app in another
  // language had no way to translate them.
  const french = {
    group: 'Note',
    star: (value: number) => `${value} étoile${value >= 2 ? 's' : ''}`,
  };

  const starNames = () =>
    screen.getAllByRole('radio').map(star => star.getAttribute('aria-label'));

  it('names the group and its stars from labels', () => {
    render(<Rate defaultValue={3} labels={french} />);
    expect(
      screen.getByRole('radiogroup', { name: 'Note' })
    ).toBeInTheDocument();
    expect(starNames()).toEqual([
      '1 étoile',
      '2 étoiles',
      '3 étoiles',
      '4 étoiles',
      '5 étoiles',
    ]);
    expect(screen.getByRole('radio', { name: '3 étoiles' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  });

  it('hands star the fractional value on the star it checks', () => {
    const star = vi.fn((value: number) => `${value} étoiles`);
    render(<Rate defaultValue={3.5} precision={0.5} labels={{ star }} />);
    expect(screen.getByRole('radio', { name: '3.5 étoiles' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(star).toHaveBeenCalledWith(3.5);
    expect(star).not.toHaveBeenCalledWith(4);
  });

  it('keeps the English name of any it has no label for', () => {
    render(<Rate defaultValue={2} labels={{ group: 'Note' }} />);
    expect(
      screen.getByRole('radiogroup', { name: 'Note' })
    ).toBeInTheDocument();
    expect(starNames()).toEqual([
      '1 star',
      '2 stars',
      '3 stars',
      '4 stars',
      '5 stars',
    ]);
  });

  it('keeps the "Rating" fallback for an empty group label', () => {
    render(<Rate labels={{ group: '' }} />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute(
      'aria-label',
      'Rating'
    );
  });

  it('keeps the English name of a star whose label is empty', () => {
    // A translation table missing the key returns '', which would leave the
    // star with no name.
    render(
      <Rate
        defaultValue={2}
        labels={{ star: value => (value === 2 ? '' : `${value} étoiles`) }}
      />
    );
    expect(starNames()).toEqual([
      '1 étoiles',
      '2 stars',
      '3 étoiles',
      '4 étoiles',
      '5 étoiles',
    ]);
  });

  it('lets a label or an aria-label win over labels.group', () => {
    render(
      <>
        <Rate label="Your rating" labels={french} />
        <Rate aria-label="Quality" labels={french} />
      </>
    );
    expect(
      screen.getByRole('radiogroup', { name: 'Your rating' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: 'Quality' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Note' })).toBeNull();
  });

  it('leaves the default names alone under a LocaleProvider', () => {
    // A German locale writes 3.5 as "3,5". Writing the default names that
    // way would rename the stars of every Rate already inside a provider, so
    // they stay as they were, and `star` is where a caller writes the number
    // in a locale.
    render(
      <LocaleProvider locale="de">
        <Rate defaultValue={3.5} precision={0.5} />
      </LocaleProvider>
    );
    expect(
      screen.getByRole('radiogroup', { name: 'Rating' })
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '3.5 stars' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  });
});
