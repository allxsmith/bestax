import type { MockInstance } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Autocomplete,
  AutocompleteItem,
  AutocompleteProps,
} from '../Autocomplete';
import { Field } from '../Field';
import { Control } from '../Control';
import {
  ShadowPreview,
  mouseInFromPage,
  previewRoot,
} from '../../__tests__/shadowPreview';
import {
  announceDelay,
  announcementLifetime,
} from '../../helpers/statusRegion';

const fruits = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry'];

const countries = [
  { value: 'us', label: 'United States' },
  { value: 'ca', label: 'Canada' },
  { value: 'uk', label: 'United Kingdom' },
];

/**
 * Each id reference under `root` that names no element in the document, as
 * `attribute=id`, so a reference left pointing at nothing shows up by name.
 */
const danglingIdRefs = (root: HTMLElement): string[] => {
  const attributes = [
    'aria-labelledby',
    'aria-describedby',
    'aria-controls',
    'aria-activedescendant',
    'for',
  ];
  return Array.from(root.querySelectorAll('*')).flatMap(el =>
    attributes.flatMap(attribute =>
      (el.getAttribute(attribute) ?? '')
        .split(/\s+/)
        .filter(id => id && !document.getElementById(id))
        .map(id => `${attribute}=${id}`)
    )
  );
};

describe('Autocomplete', () => {
  describe('Rendering', () => {
    it('renders an input element', () => {
      render(<Autocomplete data={fruits} />);
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('renders with placeholder', () => {
      render(<Autocomplete data={fruits} placeholder="Search..." />);
      expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
    });

    it('renders with autocomplete class', () => {
      const { container } = render(<Autocomplete data={fruits} />);
      expect(container.querySelector('.autocomplete')).toHaveClass(
        'autocomplete'
      );
    });

    it('does not show dropdown initially', () => {
      render(<Autocomplete data={fruits} />);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('defaultValue', () => {
    it("starts with the text and stays the user's to change", async () => {
      const user = userEvent.setup();
      const onInput = vi.fn();
      render(
        <Autocomplete data={fruits} defaultValue="Ban" onInput={onInput} />
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveValue('Ban');
      expect(onInput).not.toHaveBeenCalled();
      await user.type(input, 'a');
      expect(input).toHaveValue('Bana');
      expect(onInput).toHaveBeenLastCalledWith('Bana');
      await user.click(screen.getByRole('option', { name: 'Banana' }));
      expect(input).toHaveValue('Banana');
    });

    it('posts with the form, on the input and nowhere else', () => {
      const { container } = render(
        <form>
          <Autocomplete data={fruits} name="fruit" defaultValue="Cherry" />
        </form>
      );
      const form = container.querySelector('form') as HTMLFormElement;
      expect(Array.from(new FormData(form).entries())).toEqual([
        ['fruit', 'Cherry'],
      ]);
      const wrapper = container.querySelector('.autocomplete') as HTMLElement;
      expect(wrapper).not.toHaveAttribute('defaultvalue');
      expect(wrapper).not.toHaveAttribute('value');
    });

    it('only sets the start: a later one changes nothing', () => {
      const { rerender } = render(
        <Autocomplete data={fruits} defaultValue="Apple" />
      );
      rerender(<Autocomplete data={fruits} defaultValue="Date" />);
      expect(screen.getByRole('combobox')).toHaveValue('Apple');
    });

    it('gives way to value', () => {
      render(
        <Autocomplete
          data={fruits}
          value="Date"
          defaultValue="Apple"
          onInput={() => {}}
        />
      );
      expect(screen.getByRole('combobox')).toHaveValue('Date');
    });

    it('turns a number or an array into text, as an input does', () => {
      const { unmount } = render(
        <Autocomplete data={['2024', '2025']} defaultValue={2025} />
      );
      expect(screen.getByRole('combobox')).toHaveValue('2025');
      unmount();
      render(<Autocomplete data={fruits} defaultValue={['a', 'b']} />);
      expect(screen.getByRole('combobox')).toHaveValue('a,b');
    });

    it('starts empty on a null from untyped code, as an input does', () => {
      const untyped = { defaultValue: null } as unknown as Pick<
        AutocompleteProps,
        'defaultValue'
      >;
      render(<Autocomplete data={fruits} {...untyped} />);
      expect(screen.getByRole('combobox')).toHaveValue('');
    });

    it('shows the clear button, which empties it', async () => {
      const user = userEvent.setup();
      render(<Autocomplete data={fruits} defaultValue="Apple" clearable />);
      await user.click(screen.getByRole('button', { name: 'Clear' }));
      expect(screen.getByRole('combobox')).toHaveValue('');
    });
  });

  describe('Filtering', () => {
    it('shows dropdown when typing', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('filters options based on input', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'ban' } });

      expect(
        screen.getByRole('option', { name: 'Banana' })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('option', { name: 'Apple' })
      ).not.toBeInTheDocument();
    });

    it('filters case-insensitively', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'APPLE' } });

      expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument();
    });

    it('shows empty content when no matches', () => {
      render(<Autocomplete data={fruits} empty="No results" />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'xyz' } });

      expect(screen.getByText('No results')).toBeInTheDocument();
    });
  });

  describe('Selection', () => {
    it('calls onSelect when item is clicked', () => {
      const onSelect = vi.fn();
      render(<Autocomplete data={fruits} onSelect={onSelect} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'app' } });
      fireEvent.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onSelect).toHaveBeenCalledWith('Apple');
    });

    it('updates input value on selection', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'app' } });
      fireEvent.click(screen.getByRole('option', { name: 'Apple' }));

      expect(input).toHaveValue('Apple');
    });

    it('closes dropdown on selection by default', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'app' } });
      fireEvent.click(screen.getByRole('option', { name: 'Apple' }));

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('keeps dropdown open when keepOpen is true', () => {
      render(<Autocomplete data={fruits} keepOpen />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.click(screen.getByRole('option', { name: 'Apple' }));

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
  });

  describe('Object Data', () => {
    it('displays label from object data', () => {
      render(<Autocomplete data={countries} field="label" />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'can' } });

      expect(
        screen.getByRole('option', { name: 'Canada' })
      ).toBeInTheDocument();
    });

    it('returns object on selection', () => {
      const onSelect = vi.fn();
      render(
        <Autocomplete data={countries} field="label" onSelect={onSelect} />
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'can' } });
      fireEvent.click(screen.getByRole('option', { name: 'Canada' }));

      expect(onSelect).toHaveBeenCalledWith(countries[1]);
    });
  });

  describe('Keyboard Navigation', () => {
    it('opens dropdown on ArrowDown', () => {
      render(<Autocomplete data={fruits} openOnFocus />);
      const input = screen.getByRole('combobox');

      fireEvent.focus(input);
      fireEvent.keyDown(input, { key: 'ArrowDown' });

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('highlights next item on ArrowDown', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });

      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveClass('is-active');
    });

    it('highlights previous item on ArrowUp', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowUp' });

      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveClass('is-active');
    });

    it('selects highlighted item on Enter', () => {
      const onSelect = vi.fn();
      render(<Autocomplete data={fruits} onSelect={onSelect} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });

      expect(onSelect).toHaveBeenCalled();
    });

    it('closes dropdown on Escape', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      fireEvent.keyDown(input, { key: 'Escape' });

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('selects on Tab when item is highlighted', () => {
      const onSelect = vi.fn();
      render(<Autocomplete data={fruits} onSelect={onSelect} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Tab' });

      expect(onSelect).toHaveBeenCalled();
    });
  });

  describe('Keep First', () => {
    it('highlights first item when keepFirst is true', () => {
      render(<Autocomplete data={fruits} keepFirst />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveClass('is-active');
    });
  });

  describe('Open On Focus', () => {
    it('opens dropdown when focused with openOnFocus', () => {
      render(<Autocomplete data={fruits} openOnFocus />);
      const input = screen.getByRole('combobox');

      fireEvent.focus(input);

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('does not open when disabled', () => {
      render(<Autocomplete data={fruits} openOnFocus disabled />);
      const input = screen.getByRole('combobox');

      fireEvent.focus(input);

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('Clearable', () => {
    it('shows clear button when clearable and has value', () => {
      render(<Autocomplete data={fruits} clearable />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'test' } });

      expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    });

    it('does not show clear button when empty', () => {
      render(<Autocomplete data={fruits} clearable />);
      expect(
        screen.queryByRole('button', { name: 'Clear' })
      ).not.toBeInTheDocument();
    });

    it('clears input when clear button is clicked', () => {
      const onInput = vi.fn();
      const onSelect = vi.fn();
      render(
        <Autocomplete
          data={fruits}
          clearable
          onInput={onInput}
          onSelect={onSelect}
        />
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'test' } });
      fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

      expect(onInput).toHaveBeenLastCalledWith('');
      expect(onSelect).toHaveBeenCalledWith(null);
    });

    it('reaches the clear button by keyboard and clears with Enter or Space', async () => {
      const user = userEvent.setup();
      const onInput = vi.fn();
      render(<Autocomplete data={fruits} clearable onInput={onInput} />);
      const input = screen.getByRole('combobox');

      for (const key of ['{Enter}', ' ']) {
        await user.type(input, 'ap');
        await user.tab();
        expect(screen.getByRole('button', { name: 'Clear' })).toHaveFocus();
        await user.keyboard(key);
        expect(onInput).toHaveBeenLastCalledWith('');
        expect(input).toHaveValue('');
        expect(input).toHaveFocus();
      }
    });

    it('does not show clear button when disabled', () => {
      render(<Autocomplete data={fruits} clearable disabled />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'test' } });

      expect(
        screen.queryByRole('button', { name: 'Clear' })
      ).not.toBeInTheDocument();
    });

    it('gives way to the loading spinner of a Control it sits in', () => {
      const autocomplete = (
        <Autocomplete data={fruits} value="Apple" clearable />
      );
      const wrappers = {
        'Field > Control': (isLoading: boolean) => (
          <Field>
            <Control isLoading={isLoading}>{autocomplete}</Control>
          </Field>
        ),
        'bare Control': (isLoading: boolean) => (
          <Control isLoading={isLoading}>{autocomplete}</Control>
        ),
      };
      for (const [name, wrap] of Object.entries(wrappers)) {
        const loading = render(wrap(true));
        expect({
          name,
          clear: loading.queryByRole('button', { name: 'Clear' }),
        }).toEqual({ name, clear: null });
        loading.unmount();

        const idle = render(wrap(false));
        expect(idle.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
        idle.unmount();
      }
    });

    it('gives way to its own loading spinner, which sits in the same spot', () => {
      render(<Autocomplete data={fruits} value="Apple" clearable loading />);
      expect(
        screen.queryByRole('button', { name: 'Clear' })
      ).not.toBeInTheDocument();
    });
  });

  describe('Loading', () => {
    it('shows loading state', () => {
      const { container } = render(<Autocomplete data={fruits} loading />);
      expect(container.querySelector('.is-loading')).toBeInTheDocument();
    });
  });

  describe('Disabled', () => {
    it('disables the input', () => {
      render(<Autocomplete data={fruits} disabled />);
      expect(screen.getByRole('combobox')).toBeDisabled();
    });

    it('does not respond to keyboard when disabled', () => {
      render(<Autocomplete data={fruits} disabled />);
      const input = screen.getByRole('combobox');

      fireEvent.keyDown(input, { key: 'ArrowDown' });

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('Colors', () => {
    it('applies color class to input', () => {
      render(<Autocomplete data={fruits} color="primary" />);
      expect(screen.getByRole('combobox')).toHaveClass('is-primary');
    });

    it('applies danger color', () => {
      render(<Autocomplete data={fruits} color="danger" />);
      expect(screen.getByRole('combobox')).toHaveClass('is-danger');
    });
  });

  describe('Sizes', () => {
    it('applies small size class', () => {
      const { container } = render(<Autocomplete data={fruits} size="small" />);
      expect(container.querySelector('.autocomplete')).toHaveClass('is-small');
      expect(screen.getByRole('combobox')).toHaveClass('is-small');
    });

    it('applies medium size class', () => {
      const { container } = render(
        <Autocomplete data={fruits} size="medium" />
      );
      expect(container.querySelector('.autocomplete')).toHaveClass('is-medium');
    });

    it('applies large size class', () => {
      const { container } = render(<Autocomplete data={fruits} size="large" />);
      expect(container.querySelector('.autocomplete')).toHaveClass('is-large');
    });
  });

  describe('Custom Template', () => {
    it('renders custom item template', () => {
      render(
        <Autocomplete
          data={countries}
          field="label"
          itemTemplate={item => (
            <span data-testid="custom">
              {(item as { label: string }).label}
            </span>
          )}
        />
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'can' } });

      expect(screen.getByTestId('custom')).toBeInTheDocument();
    });
  });

  describe('Header and Footer', () => {
    it('renders header in dropdown', () => {
      render(
        <Autocomplete data={fruits} openOnFocus header={<span>Header</span>} />
      );
      const input = screen.getByRole('combobox');

      fireEvent.focus(input);

      expect(screen.getByText('Header')).toBeInTheDocument();
    });

    it('renders footer in dropdown', () => {
      render(
        <Autocomplete data={fruits} openOnFocus footer={<span>Footer</span>} />
      );
      const input = screen.getByRole('combobox');

      fireEvent.focus(input);

      expect(screen.getByText('Footer')).toBeInTheDocument();
    });

    // The dropdown's parts, in order, by what each one is.
    const dropdownParts = (container: HTMLElement) =>
      Array.from(
        container.querySelector('.dropdown-content')?.children ?? [],
        part =>
          part.getAttribute('role') ??
          (part.className.includes('dropdown-item') ? 'empty' : part.className)
      );

    it('keeps the listbox to options, with the header above it and the footer below', () => {
      const { container } = render(
        <Autocomplete
          data={fruits}
          header={<span>Header</span>}
          footer={<span>Footer</span>}
        />
      );
      fireEvent.change(screen.getByRole('combobox'), {
        target: { value: 'e' },
      });

      const listbox = screen.getByRole('listbox');
      const owned = Array.from(listbox.children);
      expect(owned.length).toBeGreaterThan(0);
      owned.forEach(child => expect(child).toHaveAttribute('role', 'option'));

      expect(dropdownParts(container)).toEqual([
        'dropdown-header',
        'listbox',
        'dropdown-footer',
      ]);
      for (const text of ['Header', 'Footer']) {
        expect(listbox).not.toContainElement(screen.getByText(text));
        expect(screen.getByText(text)).toBeVisible();
      }
    });

    it('shows the empty content between the header and footer, with no listbox', () => {
      const { container } = render(
        <Autocomplete
          data={fruits}
          header={<span>Header</span>}
          footer={<span>Footer</span>}
          empty="No results"
        />
      );
      fireEvent.change(screen.getByRole('combobox'), {
        target: { value: 'xyz' },
      });

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(dropdownParts(container)).toEqual([
        'dropdown-header',
        'empty',
        'dropdown-footer',
      ]);
      for (const text of ['Header', 'No results', 'Footer']) {
        expect(screen.getByText(text)).toBeVisible();
      }
    });
  });

  describe('Disabled Items', () => {
    it('does not select disabled items', () => {
      const dataWithDisabled = [
        { value: 'a', label: 'Apple', disabled: true },
        { value: 'b', label: 'Banana' },
      ];
      const onSelect = vi.fn();
      render(
        <Autocomplete
          data={dataWithDisabled}
          field="label"
          onSelect={onSelect}
        />
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onSelect).not.toHaveBeenCalled();
    });

    it('applies disabled class to disabled items', () => {
      const dataWithDisabled = [{ value: 'a', label: 'Apple', disabled: true }];
      render(<Autocomplete data={dataWithDisabled} field="label" />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      expect(screen.getByRole('option', { name: 'Apple' })).toHaveClass(
        'is-disabled'
      );
    });
  });

  describe('Click Outside', () => {
    it('closes dropdown on click outside', () => {
      render(
        <div>
          <Autocomplete data={fruits} />
          <button>Outside</button>
        </div>
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('selects highlighted on click outside when selectOnClickOutside is true', () => {
      const onSelect = vi.fn();
      render(
        <div>
          <Autocomplete
            data={fruits}
            onSelect={onSelect}
            selectOnClickOutside
          />
          <button>Outside</button>
        </div>
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));

      expect(onSelect).toHaveBeenCalled();
    });
  });

  // The outside-click listener reads what to select, and the latest
  // `onSelect`, when a click arrives, so it stays put while the list is
  // open: arrowing through suggestions, or a parent that renders with an
  // inline `onSelect`, doesn't take it off and put it back. React can render
  // between two listeners for one event, and the browser runs neither a
  // listener taken off mid-event nor one added mid-event (#1186).
  describe('Click Outside while the list changes', () => {
    const Page = ({
      onSelect,
    }: {
      onSelect: (item: AutocompleteItem | string | null) => void;
    }) => (
      <div>
        <Autocomplete
          data={fruits}
          selectOnClickOutside
          onSelect={item => onSelect(item)}
        />
        <button>Outside</button>
      </div>
    );

    const mousedownCalls = (spy: MockInstance) =>
      spy.mock.calls.filter(([type]) => type === 'mousedown');

    it('keeps its listener while the user arrows through suggestions and the parent renders', () => {
      const onSelect = vi.fn();
      const { rerender } = render(<Page onSelect={onSelect} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      const addSpy = vi.spyOn(document, 'addEventListener');
      const removeSpy = vi.spyOn(document, 'removeEventListener');
      try {
        fireEvent.keyDown(input, { key: 'ArrowDown' });
        fireEvent.keyDown(input, { key: 'ArrowDown' });
        rerender(<Page onSelect={onSelect} />);
        expect(mousedownCalls(addSpy)).toHaveLength(0);
        expect(mousedownCalls(removeSpy)).toHaveLength(0);
      } finally {
        addSpy.mockRestore();
        removeSpy.mockRestore();
      }
    });

    it('selects the suggestion highlighted last, through the onSelect of the latest render', () => {
      const first = vi.fn();
      const latest = vi.fn();
      const { rerender } = render(<Page onSelect={first} />);
      const input = screen.getByRole('combobox');
      // Apple, Banana and Date.
      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      rerender(<Page onSelect={latest} />);

      fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));

      expect(latest).toHaveBeenCalledWith('Banana');
      expect(first).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    // Typing leaves the highlight where it was, so a list that narrows or
    // empties can leave it past the last suggestion. There's nothing there to
    // select, and the click still closes the dropdown.
    it.each([
      ['narrows to before the highlight', 3, 'ap'],
      ['empties', 1, 'azz'],
    ])(
      'selects nothing on a click outside once the list %s, and closes',
      (_, arrows, typed) => {
        const onSelect = vi.fn();
        const onError = vi.fn((e: ErrorEvent) => e.preventDefault());
        window.addEventListener('error', onError);
        try {
          render(
            <div>
              <Autocomplete
                data={fruits}
                selectOnClickOutside
                onSelect={onSelect}
                empty="Nothing matches"
              />
              <button>Outside</button>
            </div>
          );
          const input = screen.getByRole('combobox');
          // Apple, Banana and Date.
          fireEvent.change(input, { target: { value: 'a' } });
          for (let i = 0; i < arrows; i += 1) {
            fireEvent.keyDown(input, { key: 'ArrowDown' });
          }
          fireEvent.change(input, { target: { value: typed } });

          fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));

          expect(onError).not.toHaveBeenCalled();
          expect(onSelect).not.toHaveBeenCalled();
          expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
          expect(screen.queryByText('Nothing matches')).not.toBeInTheDocument();
        } finally {
          window.removeEventListener('error', onError);
        }
      }
    );

    // A disabled suggestion can't be picked, so a click outside with one
    // highlighted only closes the dropdown, as Enter on it does.
    it('selects nothing on a click outside with a disabled suggestion highlighted', () => {
      const onSelect = vi.fn();
      render(
        <div>
          <Autocomplete
            data={[
              { value: 'banana', label: 'Banana' },
              { value: 'blueberry', label: 'Blueberry', disabled: true },
            ]}
            field="label"
            selectOnClickOutside
            onSelect={onSelect}
          />
          <button>Outside</button>
        </div>
      );
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'b' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(screen.getByRole('option', { name: 'Blueberry' })).toHaveClass(
        'is-active'
      );

      fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));

      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('Controlled Value', () => {
    it('uses controlled value', () => {
      render(<Autocomplete data={fruits} value="Test" />);
      expect(screen.getByRole('combobox')).toHaveValue('Test');
    });

    it('calls onInput when value changes', () => {
      const onInput = vi.fn();
      render(<Autocomplete data={fruits} value="" onInput={onInput} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'new' } });

      expect(onInput).toHaveBeenCalledWith('new');
    });
  });

  describe('Accessibility', () => {
    it('has combobox role', () => {
      render(<Autocomplete data={fruits} />);
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('has aria-expanded attribute', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      expect(input).toHaveAttribute('aria-expanded', 'false');

      fireEvent.change(input, { target: { value: 'a' } });

      expect(input).toHaveAttribute('aria-expanded', 'true');
    });

    it('has aria-haspopup attribute', () => {
      render(<Autocomplete data={fruits} />);
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-haspopup',
        'listbox'
      );
    });

    it('has aria-autocomplete attribute', () => {
      render(<Autocomplete data={fruits} />);
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-autocomplete',
        'list'
      );
    });

    it('has listbox role on dropdown', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('has option role on items', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
    });

    it('points the combobox at its listbox with aria-controls', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });
      const listbox = screen.getByRole('listbox');
      expect(listbox.id).toBeTruthy();
      expect(input).toHaveAttribute('aria-controls', listbox.id);
    });

    it('keeps aria-expanded false while no list is on screen', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'zzz' } });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });

    it('leaves aria-controls off while no list is on screen, so it never dangles', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');
      expect(input).not.toHaveAttribute('aria-controls');
      fireEvent.change(input, { target: { value: 'zzz' } });
      expect(input).not.toHaveAttribute('aria-controls');
      fireEvent.change(input, { target: { value: 'a' } });
      expect(input).toHaveAttribute(
        'aria-controls',
        screen.getByRole('listbox').id
      );
      fireEvent.keyDown(input, { key: 'Escape' });
      expect(input).not.toHaveAttribute('aria-controls');
    });

    it('leaves the combobox collapsed and pointing at nothing while only the empty content shows', () => {
      const { container } = render(
        <Autocomplete data={fruits} empty="No results" />
      );
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(input).toHaveAttribute('aria-expanded', 'true');
      expect(input).toHaveAttribute('aria-activedescendant');

      fireEvent.change(input, { target: { value: 'xyz' } });

      expect(screen.getByText('No results')).toBeInTheDocument();
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).not.toHaveAttribute('aria-controls');
      expect(input).not.toHaveAttribute('aria-activedescendant');
      expect(danglingIdRefs(container)).toEqual([]);
    });

    it('points aria-activedescendant at the highlighted option', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });
      expect(input).not.toHaveAttribute('aria-activedescendant');

      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      const second = screen.getAllByRole('option')[1];
      expect(second).toHaveAttribute('aria-selected', 'true');
      expect(input).toHaveAttribute('aria-activedescendant', second.id);

      fireEvent.keyDown(input, { key: 'Escape' });
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    it('drops aria-activedescendant when filtering leaves the highlight behind', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'e' } });
      for (let i = 0; i < 4; i++) {
        fireEvent.keyDown(input, { key: 'ArrowDown' });
      }
      expect(input).toHaveAttribute('aria-activedescendant');
      // "err" leaves two options, so the fourth-place highlight points past them.
      fireEvent.change(input, { target: { value: 'err' } });
      expect(screen.getAllByRole('option')).toHaveLength(2);
      expect(input).not.toHaveAttribute('aria-activedescendant');
    });

    // The label that names the input names the list too, whichever renders
    // it: the Autocomplete's own `label` or a Field's label around it, so
    // both go through the same cases. Each builds an Autocomplete labelled
    // `name`, passing `labelProps` to whichever renders the label.
    type LabelledUi = (
      name: string,
      labelProps?: { id: string }
    ) => React.ReactElement;
    // A Field label wired by hand to the input `${name}-input`, the way the
    // docs' horizontal examples wire one, with the `id` the list needs.
    const wiredByHand = (name: string, labelProps?: { id: string }) => ({
      htmlFor: `${name}-input`,
      id: `${name}-label`,
      ...labelProps,
    });
    const labelSources: Array<[string, LabelledUi]> = [
      [
        'its own label prop',
        (name, labelProps) => (
          <Autocomplete data={fruits} label={name} labelProps={labelProps} />
        ),
      ],
      [
        'its own label prop in a horizontal layout',
        (name, labelProps) => (
          <Autocomplete
            data={fruits}
            label={name}
            labelProps={labelProps}
            horizontal
          />
        ),
      ],
      [
        'its own label wired by hand to its own id',
        (name, labelProps) => (
          <Autocomplete
            data={fruits}
            id={`${name}-input`}
            label={name}
            labelProps={{ htmlFor: `${name}-input`, ...labelProps }}
          />
        ),
      ],
      [
        "a surrounding Field's label",
        (name, labelProps) => (
          <Field label={name} labelProps={labelProps}>
            <Autocomplete data={fruits} />
          </Field>
        ),
      ],
      [
        "a Field's label over its own dropped one",
        (name, labelProps) => (
          <Field label={name} labelProps={labelProps}>
            <Autocomplete data={fruits} label="Dropped" />
          </Field>
        ),
      ],
      [
        "a Field's label through a Control",
        (name, labelProps) => (
          <Field label={name} labelProps={labelProps}>
            <Control>
              <Autocomplete data={fruits} />
            </Control>
          </Field>
        ),
      ],
      [
        "a horizontal Field's label through its Field.Body",
        (name, labelProps) => (
          <Field horizontal label={name} labelProps={labelProps}>
            <Field.Body>
              <Autocomplete data={fruits} />
            </Field.Body>
          </Field>
        ),
      ],
      [
        "a Field's label wired by hand, with an id",
        (name, labelProps) => (
          <Field label={name} labelProps={wiredByHand(name, labelProps)}>
            <Autocomplete id={`${name}-input`} data={fruits} />
          </Field>
        ),
      ],
      [
        "a horizontal Field's label wired by hand into an inner Field",
        (name, labelProps) => (
          <Field
            horizontal
            label={name}
            labelProps={wiredByHand(name, labelProps)}
          >
            <Field.Body>
              <Field>
                <Autocomplete id={`${name}-input`} data={fruits} />
              </Field>
            </Field.Body>
          </Field>
        ),
      ],
      [
        "a horizontal Field's label wired by hand into an inner Field's Control",
        (name, labelProps) => (
          <Field
            horizontal
            label={name}
            labelProps={wiredByHand(name, labelProps)}
          >
            <Field.Body>
              <Field>
                <Control iconLeftName="search">
                  <Autocomplete id={`${name}-input`} data={fruits} />
                </Control>
              </Field>
            </Field.Body>
          </Field>
        ),
      ],
      // A grouped or addons Field generates no target id for its several
      // controls, but a label wired by hand has picked one with its `for`.
      [
        "a grouped Field's label wired by hand, with an id",
        (name, labelProps) => (
          <Field
            label={name}
            grouped
            labelProps={wiredByHand(name, labelProps)}
          >
            <Control>
              <Autocomplete id={`${name}-input`} data={fruits} />
            </Control>
            <Control>
              <button type="button">Go</button>
            </Control>
          </Field>
        ),
      ],
      [
        "an addons Field's label wired by hand, with an id",
        (name, labelProps) => (
          <Field
            label={name}
            hasAddons
            labelProps={wiredByHand(name, labelProps)}
          >
            <Control isExpanded>
              <Autocomplete id={`${name}-input`} data={fruits} />
            </Control>
            <Control>
              <button type="button">Go</button>
            </Control>
          </Field>
        ),
      ],
    ];

    const openList = (combobox: HTMLElement) =>
      fireEvent.change(combobox, { target: { value: 'a' } });

    it.each(labelSources)('names the listbox by %s', (_source, ui) => {
      render(ui('Fruit'));
      openList(screen.getByRole('combobox', { name: 'Fruit' }));
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAccessibleName('Fruit');
      expect(listbox).not.toHaveAttribute('aria-label');
      // The id it points at is the rendered label's own.
      const label = document.getElementById(
        listbox.getAttribute('aria-labelledby') ?? ''
      );
      expect(label?.tagName).toBe('LABEL');
      expect(label).toHaveTextContent('Fruit');
    });

    it.each(labelSources)(
      'names the listbox through a labelProps id of your own on %s',
      (_source, ui) => {
        render(ui('Fruit', { id: 'fruit-label' }));
        openList(screen.getByRole('combobox', { name: 'Fruit' }));
        const listbox = screen.getByRole('listbox');
        expect(listbox).toHaveAttribute('aria-labelledby', 'fruit-label');
        expect(listbox).toHaveAccessibleName('Fruit');
      }
    );

    it.each(labelSources)('tells two lists apart by %s', (_source, ui) => {
      render(
        <>
          {ui('Country')}
          {ui('City')}
        </>
      );
      const [country, city] = screen.getAllByRole('combobox');
      openList(country);
      openList(city);
      expect(
        screen.getByRole('listbox', { name: 'Country' })
      ).toBeInTheDocument();
      expect(screen.getByRole('listbox', { name: 'City' })).toBeInTheDocument();
    });

    it.each(labelSources)(
      'points at no missing id as the list opens and closes, labelled by %s',
      (_source, ui) => {
        const { container } = render(ui('Fruit'));
        const combobox = screen.getByRole('combobox');
        expect(danglingIdRefs(container)).toEqual([]);
        openList(combobox);
        fireEvent.keyDown(combobox, { key: 'ArrowDown' });
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-labelledby');
        expect(combobox).toHaveAttribute('aria-activedescendant');
        expect(danglingIdRefs(container)).toEqual([]);
        fireEvent.keyDown(combobox, { key: 'Escape' });
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(danglingIdRefs(container)).toEqual([]);
      }
    );

    it.each([
      ['with no label', <Autocomplete key="bare" data={fruits} />],
      [
        'under its own label opted out of the association',
        <Autocomplete
          key="own-opt-out"
          data={fruits}
          label="Fruit"
          labelProps={{ htmlFor: undefined }}
        />,
      ],
      [
        'under its own label wired to another control',
        <Autocomplete
          key="own-elsewhere"
          data={fruits}
          label="Fruit"
          labelProps={{ htmlFor: 'other' }}
        />,
      ],
      [
        "with an id of its own that a Field's label misses",
        <Field key="own-id" label="Fruit">
          <Autocomplete id="mine" data={fruits} />
        </Field>,
      ],
      [
        'in a grouped Field',
        <Field key="grouped" label="Fruit" grouped>
          <Autocomplete data={fruits} />
        </Field>,
      ],
      [
        'in a Field with addons',
        <Field key="addons" label="Fruit" hasAddons>
          <Autocomplete data={fruits} />
        </Field>,
      ],
      [
        'in a Field whose label opts out of the association',
        <Field key="opt-out" label="Fruit" labelProps={{ htmlFor: undefined }}>
          <Autocomplete data={fruits} />
        </Field>,
      ],
      [
        'in an unlabelled Field inside a labelled one',
        <Field key="nested" label="Fruit">
          <Field>
            <Autocomplete data={fruits} />
          </Field>
        </Field>,
      ],
    ])(
      'keeps the fallback name when no label names the input, %s',
      (_name, ui) => {
        render(ui);
        const combobox = screen.getByRole('combobox');
        expect(combobox).toHaveAccessibleName('');
        openList(combobox);
        const listbox = screen.getByRole('listbox');
        expect(listbox).toHaveAccessibleName('Suggestions');
        expect(listbox).not.toHaveAttribute('aria-labelledby');
      }
    );

    it.each([
      [
        'a Field label',
        <Field key="plain" label="Fruit" labelProps={{ htmlFor: 'fruit' }}>
          <Autocomplete id="fruit" data={fruits} />
        </Field>,
      ],
      [
        "a horizontal Field's label wired into an inner Field",
        <Field
          key="horizontal"
          horizontal
          label="Fruit"
          labelProps={{ htmlFor: 'fruit' }}
        >
          <Field.Body>
            <Field>
              <Autocomplete id="fruit" data={fruits} />
            </Field>
          </Field.Body>
        </Field>,
      ],
      [
        "a grouped Field's label",
        <Field
          key="grouped"
          label="Fruit"
          grouped
          labelProps={{ htmlFor: 'fruit' }}
        >
          <Control>
            <Autocomplete id="fruit" data={fruits} />
          </Control>
        </Field>,
      ],
      [
        "an addons Field's label",
        <Field
          key="addons"
          label="Fruit"
          hasAddons
          labelProps={{ htmlFor: 'fruit' }}
        >
          <Control>
            <Autocomplete id="fruit" data={fruits} />
          </Control>
        </Field>,
      ],
    ])(
      'keeps the fallback name under %s wired by hand with no id to point at',
      (_name, ui) => {
        const { container } = render(ui);
        const combobox = screen.getByRole('combobox', { name: 'Fruit' });
        expect(container.querySelector('label')).not.toHaveAttribute('id');
        openList(combobox);
        const listbox = screen.getByRole('listbox');
        expect(listbox).toHaveAccessibleName('Suggestions');
        expect(listbox).not.toHaveAttribute('aria-labelledby');
        expect(danglingIdRefs(container)).toEqual([]);
      }
    );

    it('gives each Autocomplete its own listbox id', () => {
      render(
        <>
          <Autocomplete data={fruits} />
          <Autocomplete data={fruits} />
        </>
      );
      const [a, b] = screen.getAllByRole('combobox');
      fireEvent.change(a, { target: { value: 'a' } });
      fireEvent.change(b, { target: { value: 'a' } });
      const [listA, listB] = screen.getAllByRole('listbox');
      expect(a).toHaveAttribute('aria-controls', listA.id);
      expect(b).toHaveAttribute('aria-controls', listB.id);
      expect(listA.id).not.toBe(listB.id);
    });

    it('has aria-selected on highlighted item', () => {
      render(<Autocomplete data={fruits} keepFirst />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('aria-selected', 'true');
    });

    it('has aria-disabled on disabled items', () => {
      const dataWithDisabled = [{ value: 'a', label: 'Apple', disabled: true }];
      render(<Autocomplete data={dataWithDisabled} field="label" />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      expect(screen.getByRole('option')).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });
  });

  describe('Callbacks', () => {
    it('calls onActiveChange when dropdown opens', () => {
      const onActiveChange = vi.fn();
      render(<Autocomplete data={fruits} onActiveChange={onActiveChange} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      expect(onActiveChange).toHaveBeenCalledWith(true);
    });

    it('calls onActiveChange when dropdown closes', () => {
      const onActiveChange = vi.fn();
      render(<Autocomplete data={fruits} onActiveChange={onActiveChange} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'Escape' });

      expect(onActiveChange).toHaveBeenLastCalledWith(false);
    });

    // It reports the dropdown opening or closing, not the parent rendering
    // with a new inline callback.
    it('reports each change once, to the onActiveChange of the latest render', () => {
      const Page = ({
        onActiveChange,
      }: {
        onActiveChange: (active: boolean) => void;
      }) => (
        <Autocomplete
          data={fruits}
          onActiveChange={active => onActiveChange(active)}
        />
      );
      const first = vi.fn();
      const latest = vi.fn();
      const { rerender } = render(<Page onActiveChange={first} />);
      // Where it starts, as it mounts.
      expect(first).toHaveBeenCalledTimes(1);
      expect(first).toHaveBeenCalledWith(false);

      rerender(<Page onActiveChange={latest} />);
      rerender(<Page onActiveChange={latest} />);
      expect(latest).not.toHaveBeenCalled();

      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });
      expect(latest).toHaveBeenCalledTimes(1);
      expect(latest).toHaveBeenLastCalledWith(true);

      fireEvent.keyDown(input, { key: 'Escape' });
      expect(latest).toHaveBeenCalledTimes(2);
      expect(latest).toHaveBeenLastCalledWith(false);
      expect(first).toHaveBeenCalledTimes(1);
    });
  });

  describe('Ref Forwarding', () => {
    it('forwards ref to input element', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<Autocomplete data={fruits} ref={ref} />);
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
    });

    it('supports callback refs', () => {
      const refCallback = vi.fn();
      render(<Autocomplete data={fruits} ref={refCallback} />);
      expect(refCallback).toHaveBeenCalledWith(expect.any(HTMLInputElement));
    });
  });

  describe('ArrowDown opens closed dropdown', () => {
    it('opens dropdown on ArrowDown when closed (without openOnFocus)', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      // Dropdown is closed initially (no openOnFocus, no input value)
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

      fireEvent.keyDown(input, { key: 'ArrowDown' });

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
  });

  describe('Infinite Scroll', () => {
    // What scrolls is the dropdown, which holds the header and footer as well
    // as the listbox.
    const scrollingDropdown = () =>
      screen.getByRole('listbox').closest('.dropdown-content') as HTMLElement;

    it('calls onInfiniteScroll when scrolled near bottom', () => {
      const onInfiniteScroll = vi.fn();
      render(
        <Autocomplete
          data={fruits}
          checkInfiniteScroll
          infiniteScrollDistance={50}
          onInfiniteScroll={onInfiniteScroll}
        />
      );
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });

      const dropdown = scrollingDropdown();

      // Force the dropdown div's scroll metrics so the threshold triggers.
      Object.defineProperty(dropdown, 'scrollHeight', {
        configurable: true,
        value: 500,
      });
      Object.defineProperty(dropdown, 'clientHeight', {
        configurable: true,
        value: 200,
      });
      Object.defineProperty(dropdown, 'scrollTop', {
        configurable: true,
        writable: true,
        value: 260, // 500 - 260 - 200 = 40 <= 50 -> triggers
      });

      fireEvent.scroll(dropdown);

      expect(onInfiniteScroll).toHaveBeenCalled();
    });

    it('does not call onInfiniteScroll when far from bottom', () => {
      const onInfiniteScroll = vi.fn();
      render(
        <Autocomplete
          data={fruits}
          checkInfiniteScroll
          infiniteScrollDistance={50}
          onInfiniteScroll={onInfiniteScroll}
        />
      );
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });

      const dropdown = scrollingDropdown();
      Object.defineProperty(dropdown, 'scrollHeight', {
        configurable: true,
        value: 500,
      });
      Object.defineProperty(dropdown, 'clientHeight', {
        configurable: true,
        value: 200,
      });
      Object.defineProperty(dropdown, 'scrollTop', {
        configurable: true,
        writable: true,
        value: 0, // 500 - 0 - 200 = 300 > 50 -> no trigger
      });

      fireEvent.scroll(dropdown);

      expect(onInfiniteScroll).not.toHaveBeenCalled();
    });

    it('does nothing when checkInfiniteScroll is disabled', () => {
      const onInfiniteScroll = vi.fn();
      render(
        <Autocomplete data={fruits} onInfiniteScroll={onInfiniteScroll} />
      );
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });

      fireEvent.scroll(scrollingDropdown());

      expect(onInfiniteScroll).not.toHaveBeenCalled();
    });
  });

  describe('ScrollIntoView', () => {
    it('calls scrollIntoView when highlight changes', () => {
      const scrollIntoViewMock = vi.fn();
      // Stub scrollIntoView on the prototype so JSDOM picks it up for all anchors.
      const original = (
        HTMLElement.prototype as unknown as { scrollIntoView: () => void }
      ).scrollIntoView;
      (
        HTMLElement.prototype as unknown as { scrollIntoView: () => void }
      ).scrollIntoView = scrollIntoViewMock;

      try {
        render(<Autocomplete data={fruits} />);
        const input = screen.getByRole('combobox');

        fireEvent.change(input, { target: { value: 'a' } });
        fireEvent.keyDown(input, { key: 'ArrowDown' });

        expect(scrollIntoViewMock).toHaveBeenCalledWith({ block: 'nearest' });
      } finally {
        (
          HTMLElement.prototype as unknown as { scrollIntoView: () => void }
        ).scrollIntoView = original;
      }
    });
  });

  describe('Disabled item interactions', () => {
    it('does not change highlight on mouse-enter of disabled item', () => {
      const dataWithDisabled = [
        { value: 'a', label: 'Apple', disabled: true },
        { value: 'b', label: 'Banana' },
      ];
      render(<Autocomplete data={dataWithDisabled} field="label" />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });

      const apple = screen.getByRole('option', { name: 'Apple' });

      // Mouse enter on disabled item should be a no-op
      fireEvent.mouseEnter(apple);

      expect(apple).not.toHaveClass('is-active');
    });

    it('changes highlight on mouse-enter of enabled item', () => {
      const dataWithDisabled = [
        { value: 'a', label: 'Apple', disabled: true },
        { value: 'b', label: 'Banana' },
      ];
      render(<Autocomplete data={dataWithDisabled} field="label" />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'b' } });

      const banana = screen.getByRole('option', { name: 'Banana' });
      fireEvent.mouseEnter(banana);

      expect(banana).toHaveClass('is-active');

      // Leaving it keeps the highlight, as the keys' does.
      fireEvent.mouseLeave(banana);
      expect(banana).toHaveClass('is-active');
    });
  });

  // The pointer moving between an option's own elements isn't coming onto
  // it, so it leaves the highlight where the keys put it.
  it('keeps the keys’ highlight while the pointer moves within another option', () => {
    render(
      <Autocomplete
        data={fruits}
        itemTemplate={item => (
          <span>
            <b>{String(item)}</b> <i>fruit</i>
          </span>
        )}
      />
    );
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'a' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const options = screen.getAllByRole('option');
    expect(options[1]).toHaveClass('is-active');

    const [bold, italic] = Array.from(options[0].querySelectorAll('b, i'));
    fireEvent.mouseOver(italic, { relatedTarget: bold });
    expect(options[1]).toHaveClass('is-active');
    expect(options[0]).not.toHaveClass('is-active');
  });

  // A pointer that came onto an option in a shadow root from the page around
  // it didn't highlight it (#2341), as with Carousel (#2309) and Toast
  // (#2316). The browser's mouseout on the page names only the shadow host,
  // so React made no enter for the option.
  describe('in a shadow root the page portals into', () => {
    const combobox = () =>
      previewRoot().querySelector<HTMLInputElement>('[role="combobox"]')!;
    const options = () => previewRoot().querySelectorAll('[role="option"]');

    it('highlights an option the pointer came onto from the page', () => {
      render(
        <ShadowPreview>
          <Autocomplete data={['apple', 'avocado']} />
        </ShadowPreview>
      );
      fireEvent.change(combobox(), { target: { value: 'a' } });
      expect(options()).toHaveLength(2);
      fireEvent.keyDown(combobox(), { key: 'ArrowDown' });
      expect(options()[0]).toHaveClass('is-active');

      mouseInFromPage(options()[1]);
      expect(options()[1]).toHaveClass('is-active');
      expect(options()[0]).not.toHaveClass('is-active');

      fireEvent.keyDown(combobox(), { key: 'Enter' });
      expect(combobox()).toHaveValue('avocado');
    });

    it('highlights an option whose itemTemplate content the pointer came onto from the page', () => {
      render(
        <ShadowPreview>
          <Autocomplete
            data={['apple', 'avocado']}
            itemTemplate={item => (
              <span>
                <b>{String(item)}</b> <i>fruit</i>
              </span>
            )}
          />
        </ShadowPreview>
      );
      fireEvent.change(combobox(), { target: { value: 'a' } });
      mouseInFromPage(options()[1].querySelector('b')!);
      expect(options()[1]).toHaveClass('is-active');
    });

    it('still skips a disabled option the pointer came onto from the page', () => {
      render(
        <ShadowPreview>
          <Autocomplete
            data={[
              { value: 'a', label: 'Apple', disabled: true },
              { value: 'b', label: 'Avocado' },
            ]}
            field="label"
          />
        </ShadowPreview>
      );
      fireEvent.change(combobox(), { target: { value: 'a' } });
      mouseInFromPage(options()[0]);
      expect(options()[0]).not.toHaveClass('is-active');
    });
  });

  describe('Inside Field', () => {
    it('renders without inner Field when wrapped in Field', () => {
      const { container } = render(
        <Field label="Wrapper">
          <Autocomplete data={fruits} message="A message" />
        </Field>
      );

      // Should only have one .field (the outer Field), not a nested one.
      expect(container.querySelectorAll('.field').length).toBe(1);
      expect(screen.getByText('A message')).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });
  });

  describe('Branch coverage', () => {
    it('renders with no data prop (default empty array)', () => {
      // Cast to bypass required-prop type check since we're testing the default.
      const Comp = Autocomplete as unknown as React.ComponentType<
        Record<string, unknown>
      >;
      render(<Comp />);
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('falls back to value when field key is missing', () => {
      const data = [{ value: 'fallback-value' }];
      render(<Autocomplete data={data} field="label" />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'fall' } });

      expect(
        screen.getByRole('option', { name: 'fallback-value' })
      ).toBeInTheDocument();
    });

    it('returns empty string when field and value are both missing', () => {
      // Neither `field` nor `value` is present — which `AutocompleteItem`
      // forbids, and which is exactly the fallback under test.
      const data = [{ foo: 'bar' }] as unknown as AutocompleteItem[];
      render(<Autocomplete data={data} field="label" />);
      const input = screen.getByRole('combobox');

      // Open dropdown via keyboard so we don't filter anything out
      fireEvent.keyDown(input, { key: 'ArrowDown' });

      // Empty string display value -> option exists with empty name
      expect(screen.getAllByRole('option').length).toBe(1);
    });

    it('does not open dropdown when input change has empty newValue', () => {
      const onInput = vi.fn();
      // Controlled with current value 'x', dispatch a change to '' -> branch !isActive && !newValue is false-side
      render(<Autocomplete data={fruits} value="x" onInput={onInput} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: '' } });

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onInput).toHaveBeenCalledWith('');
    });

    it('does not update internal value on selection when controlled', () => {
      const onSelect = vi.fn();
      const onInput = vi.fn();
      render(
        <Autocomplete
          data={fruits}
          value="a"
          onSelect={onSelect}
          onInput={onInput}
        />
      );
      const input = screen.getByRole('combobox');

      // Open dropdown via keyboard since value is already 'a' (no change event would fire)
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onSelect).toHaveBeenCalledWith('Apple');
      // Controlled value remains 'a' — internal state did not override it.
      expect(input).toHaveValue('a');
    });

    it('does not update internal value on clear when controlled', () => {
      const onInput = vi.fn();
      const onSelect = vi.fn();
      render(
        <Autocomplete
          data={fruits}
          value="something"
          clearable
          onInput={onInput}
          onSelect={onSelect}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

      expect(onInput).toHaveBeenCalledWith('');
      expect(onSelect).toHaveBeenCalledWith(null);
      // Value stays 'something' because parent controls it.
      expect(screen.getByRole('combobox')).toHaveValue('something');
    });

    it('closes on click outside without selecting when no item is highlighted (selectOnClickOutside)', () => {
      const onSelect = vi.fn();
      render(
        <div>
          <Autocomplete
            data={fruits}
            onSelect={onSelect}
            selectOnClickOutside
          />
          <button>Outside</button>
        </div>
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      // No ArrowDown -> highlightedIndex stays at -1
      fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));

      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('caps ArrowDown at last item', () => {
      render(<Autocomplete data={['One', 'Two']} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: '' } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' }); // should stay at last

      const options = screen.getAllByRole('option');
      expect(options[1]).toHaveClass('is-active');
    });

    it('does not move on ArrowUp when no item is highlighted', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'ArrowUp' }); // highlight stays at -1

      const options = screen.getAllByRole('option');
      options.forEach(opt => expect(opt).not.toHaveClass('is-active'));
    });

    it('does nothing on Enter when no item is highlighted', () => {
      const onSelect = vi.fn();
      render(<Autocomplete data={fruits} onSelect={onSelect} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'Enter' });

      expect(onSelect).not.toHaveBeenCalled();
    });

    it('closes on Tab without selecting when no item is highlighted', () => {
      const onSelect = vi.fn();
      render(<Autocomplete data={fruits} onSelect={onSelect} />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      fireEvent.keyDown(input, { key: 'Tab' });

      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('does not throw when onInfiniteScroll callback is omitted', () => {
      render(<Autocomplete data={fruits} checkInfiniteScroll />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });

      const dropdown = screen
        .getByRole('listbox')
        .closest('.dropdown-content') as HTMLElement;
      Object.defineProperty(dropdown, 'scrollHeight', {
        configurable: true,
        value: 500,
      });
      Object.defineProperty(dropdown, 'clientHeight', {
        configurable: true,
        value: 200,
      });
      Object.defineProperty(dropdown, 'scrollTop', {
        configurable: true,
        writable: true,
        value: 260,
      });

      expect(() => fireEvent.scroll(dropdown)).not.toThrow();
    });

    it('returns early in handleSelect when item is disabled (via Tab w/ keepFirst)', () => {
      const onSelect = vi.fn();
      const data = [
        { value: 'a', label: 'Apple', disabled: true },
        { value: 'b', label: 'Banana' },
      ];
      // keepFirst highlights index 0 even though it's disabled.
      // Pressing Tab calls handleSelect with the disabled item.
      render(
        <Autocomplete data={data} field="label" keepFirst onSelect={onSelect} />
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      // First item (disabled) is highlighted via keepFirst. Press Tab.
      fireEvent.keyDown(input, { key: 'Tab' });

      // handleSelect returned early -> onSelect not called
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('handles clear without onInput / onSelect callbacks (optional chains)', () => {
      // No onInput, no onSelect -> exercises the falsy side of `onInput?.` and `onSelect?.`
      render(<Autocomplete data={fruits} clearable />);
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'test' } });
      expect(() =>
        fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
      ).not.toThrow();
    });

    it('handles click outside but inside autocomplete container does not close', () => {
      render(
        <div>
          <Autocomplete data={fruits} />
        </div>
      );
      const input = screen.getByRole('combobox');

      fireEvent.change(input, { target: { value: 'a' } });
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Click on an element INSIDE the autocomplete (the input itself).
      // This exercises the `if (!isInside)` falsy branch of click-outside listener.
      fireEvent.mouseDown(input);

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('caps ArrowDown at last item (final cap branch)', () => {
      render(<Autocomplete data={['One', 'Two']} openOnFocus />);
      const input = screen.getByRole('combobox');

      fireEvent.focus(input);
      // From -1 -> 0 -> 1 -> 1 (cap)
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'ArrowDown' }); // cap branch

      const options = screen.getAllByRole('option');
      expect(options[1]).toHaveClass('is-active');
    });
  });
});

describe('Autocomplete label association (#493)', () => {
  it('associates the label with the inner input via htmlFor/id', () => {
    const { container } = render(
      <Autocomplete label="Fruit" data={['Apple', 'Banana']} />
    );
    const input = screen.getByLabelText('Fruit');
    expect(input).toHaveAttribute('role', 'combobox');
    expect(input.id).toBeTruthy();
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      input.id
    );
  });

  it('applies a user-supplied id to the inner input, not the wrapper', () => {
    const { container } = render(
      <Autocomplete label="Fruit" id="fruit-input" data={['Apple']} />
    );
    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('id', 'fruit-input');
    expect(container.querySelector('.autocomplete')).not.toHaveAttribute('id');
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      'fruit-input'
    );
  });

  it('lets an explicit labelProps.htmlFor override the association', () => {
    const { container } = render(
      <Autocomplete
        label="Fruit"
        labelProps={{ htmlFor: 'other' }}
        data={['Apple']}
      />
    );
    expect(container.querySelector('label.label')).toHaveAttribute(
      'for',
      'other'
    );
    expect(screen.getByRole('combobox')).not.toHaveAttribute('id');
  });

  it('injects no id without a label', () => {
    render(<Autocomplete data={['Apple']} />);
    expect(screen.getByRole('combobox')).not.toHaveAttribute('id');
  });

  it("takes the outer Field's label in place of its own, which it drops (#939)", () => {
    const { container } = render(
      <Field label="Outer">
        <Autocomplete label="Dropped" data={['Apple']} />
      </Field>
    );
    expect(container.querySelectorAll('label').length).toBe(1);
    expect(screen.getByRole('combobox', { name: 'Outer' })).toBeInTheDocument();
  });
});

describe('Autocomplete keeps its deprecated selected and dropdown props off the page (#1080)', () => {
  // One render, since React warns about each attribute name only once per
  // test file: a test earlier in this file that passed `dropdown` would use
  // up the warning, and the console check here would pass on its own.
  it('puts neither on the wrapper, and logs no warning for dropdown', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    try {
      const { container } = render(
        <Autocomplete data={fruits} selected="Banana" dropdown />
      );

      const wrapper = container.querySelector('.autocomplete') as HTMLElement;
      expect(wrapper).not.toHaveAttribute('selected');
      expect(wrapper).not.toHaveAttribute('dropdown');
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it('does nothing with selected: the field stays empty', () => {
    render(<Autocomplete data={fruits} selected="Banana" />);

    expect(screen.getByRole('combobox')).toHaveValue('');
  });
});

describe('Autocomplete announces when nothing matches (#1066)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  // What the status region says, one entry per announcement.
  const said = () =>
    Array.from(screen.getByRole('status').children, el => el.textContent);

  const type = (value: string) =>
    fireEvent.change(screen.getByRole('combobox'), { target: { value } });

  it('has its polite status region in the page, empty, before anything is typed', () => {
    render(<Autocomplete data={fruits} empty="No results" />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toBeEmptyDOMElement();

    type('xyz');
    advance(announceDelay);

    // The announcement goes into the region that was already there.
    expect(screen.getByRole('status')).toBe(status);
    expect(said()).toEqual(['No results']);
  });

  it('announces the empty content once typing runs the matches out', () => {
    render(<Autocomplete data={fruits} empty="No results" />);

    type('ch');
    advance(announceDelay);
    expect(said()).toEqual([]);

    type('chx');
    expect(said()).toEqual([]);
    advance(announceDelay);
    expect(said()).toEqual(['No results']);
  });

  it("doesn't announce it again on each keystroke while nothing matches", () => {
    render(<Autocomplete data={fruits} empty="No results" />);
    type('x');
    advance(announceDelay);
    expect(said()).toEqual(['No results']);

    type('xy');
    advance(announceDelay);
    type('xyz');
    advance(announceDelay);
    expect(said()).toEqual(['No results']);

    advance(announcementLifetime);
    type('xyzw');
    advance(announceDelay);
    expect(said()).toEqual([]);
  });

  it('announces a second search that comes up empty', () => {
    render(<Autocomplete data={fruits} empty="No results" />);
    type('xyz');
    advance(announceDelay + announcementLifetime);

    // After matches come back.
    type('a');
    advance(announceDelay);
    expect(said()).toEqual([]);
    type('aq');
    advance(announceDelay);
    expect(said()).toEqual(['No results']);
    advance(announcementLifetime);

    // After the field is cleared.
    type('');
    type('qq');
    advance(announceDelay);
    expect(said()).toEqual(['No results']);
    advance(announcementLifetime);

    // After the list closes, with nothing matching all along.
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    type('qqq');
    advance(announceDelay);
    expect(said()).toEqual(['No results']);
  });

  it('announces a second empty search made while the first is still being read', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    try {
      render(<Autocomplete data={fruits} empty="No results" />);
      type('xyz');
      advance(announceDelay);

      type('a');
      type('aq');
      advance(announceDelay);

      // Each is a node of its own, so the second is read as it's added.
      expect(said()).toEqual(['No results', 'No results']);
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it('announces it once when matches come and go again before it was due', () => {
    render(<Autocomplete data={fruits} empty="No results" />);
    type('xyz');
    type('a');
    type('aq');
    advance(announceDelay);

    expect(said()).toEqual(['No results']);
  });

  it('stays quiet when the list opens on focus without typing', () => {
    render(
      <Autocomplete data={fruits} value="xyz" openOnFocus empty="No results" />
    );

    fireEvent.focus(screen.getByRole('combobox'));
    advance(announceDelay);

    expect(screen.getByText('No results')).toBeVisible();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('stays quiet when the list opens again without typing', () => {
    render(<Autocomplete data={fruits} empty="No results" />);
    const input = screen.getByRole('combobox');
    type('xyz');
    advance(announceDelay + announcementLifetime);

    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    advance(announceDelay);

    expect(screen.getByText('No results')).toBeVisible();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('says nothing without `empty`, as before', () => {
    render(<Autocomplete data={fruits} />);
    type('xyz');
    advance(announceDelay);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('says nothing for an empty field, even with no data to match', () => {
    render(<Autocomplete data={[]} empty="No results" />);
    type('a');
    advance(announceDelay + announcementLifetime);

    type('');
    advance(announceDelay);
    expect(screen.getByText('No results')).toBeVisible();
    expect(said()).toEqual([]);

    type('b');
    advance(announceDelay);
    expect(said()).toEqual(['No results']);
  });

  it('announces results that come in empty after the typing, and not ones that come in time', () => {
    const { rerender } = render(
      <Autocomplete data={fruits} empty="No results" />
    );
    type('ap');
    rerender(<Autocomplete data={[]} empty="No results" />);
    advance(announceDelay);
    expect(said()).toEqual(['No results']);
    advance(announcementLifetime);

    type('ch');
    rerender(<Autocomplete data={['Cherry']} empty="No results" />);
    advance(announceDelay);
    expect(said()).toEqual([]);
  });

  describe('while results load', () => {
    const loadingUi = (loading: boolean, data: string[] = []) => (
      <Autocomplete data={data} loading={loading} empty="No results" />
    );

    it('says nothing while `loading` is on, even with the empty content showing', () => {
      render(loadingUi(true));
      type('xyz');
      advance(announceDelay);

      expect(screen.getByText('No results')).toBeVisible();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('announces it once loading ends with nothing matching', () => {
      const { rerender } = render(loadingUi(true));
      type('xyz');
      advance(announceDelay);

      rerender(loadingUi(false));
      expect(said()).toEqual([]);
      advance(announceDelay);
      expect(said()).toEqual(['No results']);
    });

    it('says nothing when results arrive while loading', () => {
      const { rerender } = render(loadingUi(true));
      type('ch');
      advance(announceDelay);

      rerender(loadingUi(true, ['Cherry']));
      advance(announceDelay);
      rerender(loadingUi(false, ['Cherry']));
      advance(announceDelay);

      expect(screen.getByRole('option', { name: 'Cherry' })).toBeVisible();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('waits on a loading Control around it the same way', () => {
      const inControl = (isLoading: boolean) => (
        <Field>
          <Control isLoading={isLoading}>
            <Autocomplete data={[]} empty="No results" />
          </Control>
        </Field>
      );
      const { rerender } = render(inControl(true));
      type('xyz');
      advance(announceDelay);
      expect(said()).toEqual([]);

      rerender(inControl(false));
      advance(announceDelay);
      expect(said()).toEqual(['No results']);
    });

    it('announces each search that settles with nothing matching', () => {
      const { rerender } = render(loadingUi(true));
      type('xyz');
      rerender(loadingUi(false));
      advance(announceDelay + announcementLifetime);

      // The next keystroke starts another search, which comes back empty
      // too, and that's said once it settles.
      rerender(loadingUi(true));
      type('xyzw');
      advance(announceDelay);
      expect(said()).toEqual([]);

      rerender(loadingUi(false));
      advance(announceDelay);
      expect(said()).toEqual(['No results']);
    });
  });

  it('reads out the text the empty content renders', () => {
    render(
      <Autocomplete
        data={fruits}
        empty={
          <p>
            <span aria-hidden="true">!</span> No <strong>fruits</strong> found
          </p>
        }
      />
    );
    type('xyz');
    advance(announceDelay);

    expect(said()).toEqual(['No fruits found']);
  });

  it('is read once: the copy on screen is no live region, and the region lets its own go', () => {
    render(<Autocomplete data={fruits} empty="No results" />);
    type('xyz');
    advance(announceDelay);

    const status = screen.getByRole('status');
    const [shown, ...others] = screen
      .getAllByText('No results')
      .filter(el => !status.contains(el));
    expect(others).toEqual([]);
    expect(said()).toEqual(['No results']);
    expect(
      shown.closest('[aria-live], [role="status"], [role="alert"]')
    ).toBeNull();
    expect(shown).not.toHaveAttribute('aria-hidden');

    advance(announcementLifetime);

    expect(status).toBeEmptyDOMElement();
    expect(screen.getAllByText('No results')).toEqual([shown]);
  });
});

describe('Autocomplete keeps focus in the field on a click (#1078)', () => {
  it('cancels the press on an option, so the option takes no focus', () => {
    render(<Autocomplete data={fruits} />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'a' } });

    // fireEvent returns false when a handler called preventDefault().
    const option = screen.getByRole('option', { name: 'Banana' });
    expect(fireEvent.mouseDown(option)).toBe(false);
  });

  it('leaves focus in the field after a click picks an option', async () => {
    const user = userEvent.setup();
    render(<Autocomplete data={fruits} />);
    const input = screen.getByRole('combobox');

    await user.type(input, 'a');
    await user.click(screen.getByRole('option', { name: 'Banana' }));

    expect(input).toHaveValue('Banana');
    expect(input).toHaveFocus();
  });

  it('cancels a press on the empty message too', () => {
    render(<Autocomplete data={fruits} empty="No results found" />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'xyz' } });

    expect(fireEvent.mouseDown(screen.getByText('No results found'))).toBe(
      false
    );
  });
});

describe('Enter submits the form around an Autocomplete unless it picks (#1079)', () => {
  // user-event submits the form on an Enter that nothing prevented, the way
  // a browser does from a text field.
  const renderInForm = (props: Partial<AutocompleteProps> = {}) => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const onSelect = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Autocomplete
          name="fruit"
          data={fruits}
          onSelect={onSelect}
          {...props}
        />
        <button type="submit">Send</button>
      </form>
    );
    return { input: screen.getByRole('combobox'), onSubmit, onSelect };
  };

  it('submits with the list closed', async () => {
    const user = userEvent.setup();
    const { input, onSubmit } = renderInForm();

    // Nothing matches, so no list shows.
    await user.type(input, 'xyz');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('closes the list and submits with nothing highlighted', async () => {
    const user = userEvent.setup();
    const { input, onSubmit, onSelect } = renderInForm();

    await user.type(input, 'ap');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('ap');
  });

  it('picks the highlighted option without submitting', async () => {
    const user = userEvent.setup();
    const { input, onSubmit, onSelect } = renderInForm();

    await user.type(input, 'ap');
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onSelect).toHaveBeenCalledWith('Apple');
    expect(input).toHaveValue('Apple');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits rather than picks once the list has closed on a highlight', async () => {
    const user = userEvent.setup();
    const { input, onSubmit, onSelect } = renderInForm({ keepFirst: true });

    // keepFirst highlights "Apple", and a click away closes the list on it.
    await user.type(input, 'ap');
    await user.click(document.body);
    await user.click(input);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('ap');
  });

  it('submits when the highlighted option is disabled', async () => {
    const user = userEvent.setup();
    // keepFirst pins the highlight to the first match, which can't be picked.
    const { input, onSubmit, onSelect } = renderInForm({
      keepFirst: true,
      data: [
        { value: 'apple', label: 'Apple', disabled: true },
        { value: 'avocado', label: 'Avocado' },
      ],
    });

    await user.type(input, 'a');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('leaves a Tab alone once the list has closed on a highlight', async () => {
    const user = userEvent.setup();
    const { input, onSelect } = renderInForm({ keepFirst: true });

    await user.type(input, 'ap');
    await user.click(document.body);
    await user.click(input);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.tab();

    expect(onSelect).not.toHaveBeenCalled();
    expect(input).toHaveValue('ap');
  });
});

describe('Autocomplete opens on a highlight and leaves keys to an IME (#1081)', () => {
  // Disabled at both ends, so the first and last enabled options are
  // second and third.
  const withDisabled: AutocompleteItem[] = [
    { value: 'apple', label: 'Apple', disabled: true },
    { value: 'banana', label: 'Banana' },
    { value: 'cherry', label: 'Cherry' },
    { value: 'date', label: 'Date', disabled: true },
  ];
  const highlighted = (input: HTMLElement) =>
    input.getAttribute('aria-activedescendant');
  const optionId = (name: string) => screen.getByRole('option', { name }).id;

  it('opens a closed list on its first enabled option with Down Arrow', () => {
    render(<Autocomplete data={withDisabled} />);
    const input = screen.getByRole('combobox');

    fireEvent.keyDown(input, { key: 'ArrowDown' });

    expect(highlighted(input)).toBe(optionId('Banana'));
  });

  it('opens a closed list on its last enabled option with Up Arrow', () => {
    render(<Autocomplete data={withDisabled} />);
    const input = screen.getByRole('combobox');

    fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(highlighted(input)).toBe(optionId('Cherry'));
  });

  it('opens a closed list with nothing highlighted with Alt+Down Arrow', () => {
    render(<Autocomplete data={withDisabled} />);
    const input = screen.getByRole('combobox');

    fireEvent.keyDown(input, { key: 'ArrowDown', altKey: true });

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(highlighted(input)).toBeNull();
  });

  it('opens on the first option whichever key opens it, with keepFirst', () => {
    render(<Autocomplete data={fruits} keepFirst />);
    const input = screen.getByRole('combobox');

    fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(highlighted(input)).toBe(optionId('Apple'));
  });

  it('reaches a disabled option with the arrows but never marks it aria-selected', () => {
    render(<Autocomplete data={withDisabled} />);
    const input = screen.getByRole('combobox');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });

    const apple = screen.getByRole('option', { name: 'Apple' });
    expect(highlighted(input)).toBe(apple.id);
    expect(apple).toHaveClass('is-active');
    expect(apple).toHaveAttribute('aria-disabled', 'true');
    expect(apple).toHaveAttribute('aria-selected', 'false');
  });

  // Chrome and Firefox set isComposing. Safari can send the Enter that ends
  // a composition with isComposing false, and keyCode 229 says it instead.
  describe.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('while an IME is composing (%s)', (_, composing) => {
    it('leaves Enter to it rather than picking the highlighted option', () => {
      const onSelect = vi.fn();
      render(<Autocomplete data={fruits} keepFirst onSelect={onSelect} />);
      const input = screen.getByRole('combobox');
      fireEvent.change(input, { target: { value: 'a' } });
      expect(highlighted(input)).toBe(optionId('Apple'));

      // fireEvent returns true when nothing called preventDefault().
      expect(fireEvent.keyDown(input, { key: 'Enter', ...composing })).toBe(
        true
      );

      expect(onSelect).not.toHaveBeenCalled();
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('leaves the arrows to it', () => {
      render(<Autocomplete data={fruits} />);
      const input = screen.getByRole('combobox');

      expect(fireEvent.keyDown(input, { key: 'ArrowDown', ...composing })).toBe(
        true
      );

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });
});

describe("Autocomplete's labels (#2008)", () => {
  it('names the clear button with labels.clear', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Autocomplete
        label="Fruit"
        data={['Pomme']}
        clearable
        value="Pomme"
        onSelect={onSelect}
        labels={{ clear: 'Effacer' }}
      />
    );

    const clear = screen.getByRole('button', { name: 'Effacer' });
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();

    await user.click(clear);
    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it('keeps "Clear" without one, and puts no labels attribute on the wrapper', () => {
    const { container } = render(
      <Autocomplete
        label="Fruit"
        data={['Apple']}
        clearable
        value="Apple"
        labels={{}}
      />
    );

    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(container.querySelector('[labels]')).toBeNull();
  });
});

describe("Autocomplete's labels.suggestions (#2097)", () => {
  it('names the list when no label with an id names the field', async () => {
    const user = userEvent.setup();
    render(
      <Autocomplete
        data={['Paris', 'Lyon']}
        labels={{ suggestions: 'Propositions' }}
      />
    );
    await user.type(screen.getByRole('combobox'), 'P');

    expect(screen.getByRole('listbox')).toHaveAccessibleName('Propositions');
  });

  it('counts an empty name as none', async () => {
    const user = userEvent.setup();
    render(
      <Autocomplete data={['Paris', 'Lyon']} labels={{ suggestions: '' }} />
    );
    await user.type(screen.getByRole('combobox'), 'P');

    expect(screen.getByRole('listbox')).toHaveAccessibleName('Suggestions');
  });

  it('names the list under a label wired by hand with no id', async () => {
    const user = userEvent.setup();
    render(
      <Field label="Ville" labelProps={{ htmlFor: 'ville' }}>
        <Autocomplete
          id="ville"
          data={['Paris', 'Lyon']}
          labels={{ suggestions: 'Propositions' }}
        />
      </Field>
    );
    const input = screen.getByRole('combobox');
    expect(input).toHaveAccessibleName('Ville');

    await user.type(input, 'P');
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Propositions');
  });

  it('keeps "Suggestions" without it, and the label wins with one', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Autocomplete data={['Paris', 'Lyon']} />);
    await user.type(screen.getByRole('combobox'), 'P');
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Suggestions');
    unmount();

    render(
      <Autocomplete
        label="Ville"
        data={['Paris', 'Lyon']}
        labels={{ suggestions: 'Propositions' }}
      />
    );
    await user.type(screen.getByRole('combobox'), 'P');
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Ville');
  });
});
