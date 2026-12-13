import { render, screen } from '@testing-library/react';
import Checkboxes from '../Checkboxes';
import Checkbox from '../Checkbox';
import { Field } from '../Field';
import { Control } from '../Control';
import { ConfigProvider } from '../../helpers/Config';

describe('Checkboxes', () => {
  it('renders children (Checkbox components) inside a div with class "checkboxes"', () => {
    render(
      <Checkboxes>
        <Checkbox>One</Checkbox>
        <Checkbox>Two</Checkbox>
      </Checkboxes>
    );
    const wrapper = screen.getByText('One').closest('.checkboxes');
    expect(wrapper).toBeInTheDocument();
    expect(wrapper?.classList.contains('checkboxes')).toBe(true);

    // Both checkboxes rendered
    expect(screen.getByLabelText('One')).toBeInTheDocument();
    expect(screen.getByLabelText('Two')).toBeInTheDocument();
  });

  it('applies additional className and Bulma helper classes', () => {
    render(
      <Checkboxes className="my-extra-class" m="2">
        <Checkbox>Extra</Checkbox>
      </Checkboxes>
    );
    const wrapper = screen.getByText('Extra').closest('.checkboxes');
    expect(wrapper).toHaveClass('my-extra-class');
    // Bulma helper class (assuming useBulmaClasses supports m={2} and returns "m-2")
    // If your helper produces a different class, adjust the test
    // This line is resilient to any output containing "m-" for margin
    expect(
      Array.from(wrapper?.classList ?? []).some(cls => cls.startsWith('m-'))
    ).toBe(true);
  });

  it('passes other props to the wrapper', () => {
    render(
      <Checkboxes data-testid="checkboxes-wrapper">
        <Checkbox>Check</Checkbox>
      </Checkboxes>
    );
    expect(screen.getByTestId('checkboxes-wrapper')).toBeInTheDocument();
  });

  it('renders with no children without crashing', () => {
    render(<Checkboxes />);
    const wrapper = document.querySelector('.checkboxes');
    expect(wrapper).toBeInTheDocument();
  });

  it('applies classPrefix when provided', () => {
    render(
      <ConfigProvider classPrefix="custom-">
        <Checkboxes>
          <Checkbox>Test</Checkbox>
        </Checkboxes>
      </ConfigProvider>
    );
    const wrapper = screen.getByText('Test').closest('.custom-checkboxes');
    expect(wrapper).toBeInTheDocument();
  });

  describe('ClassPrefix', () => {
    it('applies prefix to classes when provided', () => {
      render(
        <ConfigProvider classPrefix="bulma-">
          <Checkboxes data-testid="checkboxes">
            <Checkbox>Test</Checkbox>
          </Checkboxes>
        </ConfigProvider>
      );
      const checkboxes = screen.getByTestId('checkboxes');
      expect(checkboxes).toHaveClass('bulma-checkboxes');
    });

    it('uses default classes when no prefix is provided', () => {
      render(
        <Checkboxes data-testid="checkboxes">
          <Checkbox>Test</Checkbox>
        </Checkboxes>
      );
      const checkboxes = screen.getByTestId('checkboxes');
      expect(checkboxes).toHaveClass('checkboxes');
    });

    it('uses default classes when classPrefix is undefined', () => {
      render(
        <ConfigProvider classPrefix={undefined}>
          <Checkboxes data-testid="checkboxes">
            <Checkbox>Test</Checkbox>
          </Checkboxes>
        </ConfigProvider>
      );
      const checkboxes = screen.getByTestId('checkboxes');
      expect(checkboxes).toHaveClass('checkboxes');
    });

    it('applies prefix to both main class and helper classes', () => {
      render(
        <ConfigProvider classPrefix="bulma-">
          <Checkboxes m="2" data-testid="checkboxes">
            <Checkbox>Test</Checkbox>
          </Checkboxes>
        </ConfigProvider>
      );
      const checkboxes = screen.getByTestId('checkboxes');
      expect(checkboxes).toHaveClass('bulma-checkboxes');
      expect(checkboxes).toHaveClass('bulma-m-2');
    });

    it('works without prefix', () => {
      render(
        <Checkboxes p="3" data-testid="checkboxes">
          <Checkbox>Test</Checkbox>
        </Checkboxes>
      );
      const checkboxes = screen.getByTestId('checkboxes');
      expect(checkboxes).toHaveClass('checkboxes');
      expect(checkboxes).toHaveClass('p-3');
    });
  });

  describe('inside a Field wrapper', () => {
    it('renders as a bare fragment (no extra Field wrapper) when nested in a Field', () => {
      render(
        <Field label="Tags">
          <Checkboxes message="hint" messageColor="info">
            <Checkbox>One</Checkbox>
          </Checkboxes>
        </Field>
      );
      // There should be exactly ONE field wrapper — the outer Field — and the
      // Checkboxes should not have wrapped its content in another Field.
      const fields = document.querySelectorAll('.field');
      expect(fields.length).toBe(1);

      // The help message still renders as part of the bare fragment fallback.
      const help = screen.getByText('hint');
      expect(help).toHaveClass('help');
      expect(help).toHaveClass('is-info');
    });

    it('skips wrapping in Control when already inside a Control', () => {
      render(
        <Field label="Tags">
          <Control>
            <Checkboxes data-testid="cbs">
              <Checkbox>One</Checkbox>
            </Checkboxes>
          </Control>
        </Field>
      );
      // Only ONE control wrapper — the outer Control.
      const controls = document.querySelectorAll('.control');
      expect(controls.length).toBe(1);
      expect(screen.getByTestId('cbs')).toHaveClass('checkboxes');
    });
  });

  describe('controlled mode', () => {
    it('reports a click from the value the caller holds', () => {
      const handleChange = vi.fn();
      const { getByLabelText } = render(
        <Checkboxes name="tags" value={['a']} onChange={handleChange}>
          <Checkbox value="a">A</Checkbox>
          <Checkbox value="b">B</Checkbox>
        </Checkboxes>
      );
      const b = getByLabelText('B') as HTMLInputElement;
      b.click();
      expect(handleChange).toHaveBeenCalledWith(['a', 'b']);
    });

    it('changes a value it holds with no onChange to call', () => {
      // The group manages its checkboxes, since defaultValue is set.
      const { getByLabelText } = render(
        <Checkboxes name="tags" defaultValue={['a']}>
          <Checkbox value="a">A</Checkbox>
          <Checkbox value="b">B</Checkbox>
        </Checkboxes>
      );
      const b = getByLabelText('B') as HTMLInputElement;
      b.click();
      expect(b.checked).toBe(true);
    });

    it('follows value while it is given, and its own state, as it last held it, once it goes', () => {
      const handleChange = vi.fn();
      const ui = (value?: string[]) => (
        <Checkboxes
          name="tags"
          defaultValue={['a']}
          value={value}
          onChange={handleChange}
        >
          <Checkbox value="a">A</Checkbox>
          <Checkbox value="b">B</Checkbox>
          <Checkbox value="c">C</Checkbox>
        </Checkboxes>
      );
      const { getByLabelText, rerender } = render(ui());
      const box = (label: string) => getByLabelText(label) as HTMLInputElement;
      const checked = () => ['A', 'B', 'C'].map(label => box(label).checked);
      box('B').click();
      expect(checked()).toEqual([true, true, false]);

      rerender(ui(['c']));
      expect(checked()).toEqual([false, false, true]);
      // Held by the caller, so a click only reports.
      box('A').click();
      expect(handleChange).toHaveBeenLastCalledWith(['c', 'a']);
      expect(checked()).toEqual([false, false, true]);

      rerender(ui());
      expect(checked()).toEqual([true, true, false]);
    });
  });
});

describe('Compound components', () => {
  test('Checkboxes.Checkbox is the Checkbox component', () => {
    expect(Checkboxes.Checkbox).toBe(Checkbox);
  });

  test('renders checkboxes through the dot path', () => {
    render(
      <Checkboxes name="tags">
        <Checkboxes.Checkbox value="react">React</Checkboxes.Checkbox>
        <Checkboxes.Checkbox value="vue">Vue</Checkboxes.Checkbox>
      </Checkboxes>
    );
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  });
});

describe('Checkboxes group label association (#494)', () => {
  it('names the group from the label via aria-labelledby', () => {
    const { container } = render(
      <Checkboxes label="Chores">
        <Checkbox value="bed">Make the bed</Checkbox>
      </Checkboxes>
    );
    const group = screen.getByRole('group', { name: 'Chores' });
    const fieldLabel = container.querySelector('label.label') as HTMLElement;
    expect(fieldLabel.id).toBeTruthy();
    expect(group).toHaveAttribute('aria-labelledby', fieldLabel.id);
    expect(fieldLabel).not.toHaveAttribute('for');
  });

  it('uses a user-supplied labelProps.id as the target', () => {
    const { container } = render(
      <Checkboxes label="Chores" labelProps={{ id: 'chores-label' }}>
        <Checkbox value="bed">Make the bed</Checkbox>
      </Checkboxes>
    );
    expect(container.querySelector('label.label')).toHaveAttribute(
      'id',
      'chores-label'
    );
    expect(screen.getByRole('group')).toHaveAttribute(
      'aria-labelledby',
      'chores-label'
    );
  });

  it('strips a caller labelProps.htmlFor from the group label', () => {
    const { container } = render(
      <Checkboxes label="Chores" labelProps={{ htmlFor: 'some-control' }}>
        <Checkbox value="bed">Make the bed</Checkbox>
      </Checkboxes>
    );
    const fieldLabel = container.querySelector('label.label') as HTMLElement;
    expect(fieldLabel).not.toHaveAttribute('for');
    expect(screen.getByRole('group')).toHaveAttribute(
      'aria-labelledby',
      fieldLabel.id
    );
  });

  it('renders role=group without aria-labelledby when unlabeled', () => {
    render(
      <Checkboxes>
        <Checkbox value="bed">Make the bed</Checkbox>
      </Checkboxes>
    );
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-labelledby');
  });

  it("takes the outer Field's label in place of its own, which it drops (#939)", () => {
    const { container } = render(
      <Field label="Outer">
        <Checkboxes label="Dropped">
          <Checkbox value="bed">Make the bed</Checkbox>
        </Checkboxes>
      </Field>
    );
    const fieldLabel = container.querySelector('label.label') as HTMLElement;
    expect(fieldLabel).toHaveTextContent('Outer');
    expect(screen.getByRole('group', { name: 'Outer' })).toHaveAttribute(
      'aria-labelledby',
      fieldLabel.id
    );
  });

  it('lets a user aria-labelledby in rest win', () => {
    render(
      <Checkboxes label="Chores" aria-labelledby="mine">
        <Checkbox value="bed">Make the bed</Checkbox>
      </Checkboxes>
    );
    expect(screen.getByRole('group')).toHaveAttribute(
      'aria-labelledby',
      'mine'
    );
  });
});
