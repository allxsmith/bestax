import type { MockInstance } from 'vitest';
import { createRef, useState } from 'react';
import type React from 'react';
import {
  render,
  screen,
  fireEvent,
  createEvent,
  waitFor,
  act,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Dropdown,
  DropdownItem,
  DropdownDivider,
  isBrowser,
  type DropdownProps,
} from '../Dropdown';
import { ConfigProvider } from '../../helpers/Config';
import { TYPEAHEAD_TIMEOUT } from '../../helpers/useMenuKeys';
import { Modal } from '../Modal';
import { Icon } from '../../elements/Icon';
import { IconButton } from '../../elements/IconButton';
import { resetDevWarnings } from '../../helpers/devWarnings';

describe('Dropdown', () => {
  test('renders label', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('Menu')).toBeInTheDocument();
  });

  test('opens and closes on button click', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>Item 1</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    fireEvent.click(button);
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    fireEvent.click(button);
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('closes when clicking outside', async () => {
    render(
      <>
        <Dropdown label="Dropdown">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <button data-testid="outside">Outside</button>
      </>
    );
    // open the dropdown
    await userEvent.click(screen.getByRole('button', { name: /dropdown/i }));

    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // close the dropdown
    await userEvent.click(screen.getByTestId('outside'));

    // wait for the dropdown to close
    await waitFor(() =>
      expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active')
    );
  });

  test('renders all dropdown items and divider', () => {
    render(
      <Dropdown label="Dropdown">
        <DropdownItem>One</DropdownItem>
        <DropdownDivider />
        <DropdownItem>Two</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('One')).toBeInTheDocument();
    expect(screen.getByText('Two')).toBeInTheDocument();
    expect(screen.getByRole('menu')).toContainElement(screen.getByText('One'));
    expect(screen.getByRole('menu')).toContainElement(screen.getByText('Two'));
    expect(
      screen.getByRole('menu').querySelector('.dropdown-divider')
    ).toBeInTheDocument();
  });

  test('does not open if disabled', () => {
    render(
      <Dropdown label="Disabled" disabled>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /disabled/i });
    fireEvent.click(button);
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('calls onActiveChange when opened and closed', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" onActiveChange={onActiveChange}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(onActiveChange).toHaveBeenCalledWith(true);
    fireEvent.click(button);
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  test('can be controlled externally via active prop', () => {
    const { rerender } = render(
      <Dropdown label="Menu" active={false}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    rerender(
      <Dropdown label="Menu" active={true}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('closes after clicking dropdown item if closeOnClick', () => {
    render(
      <Dropdown label="Menu" closeOnClick>
        <DropdownItem>Item 1</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.click(button); // open
    const item = screen.getByText('Item 1');
    fireEvent.click(item);
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('does not close after clicking dropdown item if closeOnClick is false', () => {
    render(
      <Dropdown label="Menu" closeOnClick={false}>
        <DropdownItem>Item 1</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.click(button); // open
    const item = screen.getByText('Item 1');
    fireEvent.click(item);
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('DropdownItem supports active class', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem active>Active Item</DropdownItem>
        <DropdownItem>Inactive Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('Active Item')).toHaveClass('is-active');
    expect(screen.getByText('Inactive Item')).not.toHaveClass('is-active');
  });

  test('Dropdown and DropdownItem accept Bulma helper classes', () => {
    render(
      <Dropdown label="Helpers" m="2">
        <DropdownItem color="primary" data-testid="dd-item">
          Color
        </DropdownItem>
      </Dropdown>
    );
    const dropdown = screen.getByTestId('dropdown-root');
    expect(dropdown).toHaveClass('m-2');
    expect(screen.getByTestId('dd-item')).toHaveClass('has-text-primary');
  });

  test('DropdownItem can render as anchor or div', () => {
    // Assume DropdownItem supports 'as' prop, fallback to anchor if not
    render(
      <Dropdown label="Custom">
        <DropdownItem as="a">Anchor Item</DropdownItem>
        <DropdownItem as="div">Div Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('Anchor Item').tagName.toLowerCase()).toBe('a');
    expect(screen.getByText('Div Item').tagName.toLowerCase()).toBe('div');
  });

  test('applies is-hoverable and is-active modifiers', () => {
    render(
      <Dropdown label="Hoverable" hoverable active>
        <DropdownItem>Hoverable Item</DropdownItem>
      </Dropdown>
    );
    const root = screen.getByTestId('dropdown-root');
    expect(root).toHaveClass('is-hoverable');
    expect(root).toHaveClass('is-active');
  });

  test('applies is-right modifier', () => {
    render(
      <Dropdown label="Right" right>
        <DropdownItem>Right Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-right');
  });

  test('applies is-up modifier', () => {
    render(
      <Dropdown label="Up" up>
        <DropdownItem>Up Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-up');
  });

  test('isBrowser returns false if window or document is undefined', () => {
    expect(isBrowser(undefined, document)).toBe(false);
    expect(isBrowser(window, undefined)).toBe(false);
    expect(isBrowser(window, document)).toBe(true);
  });

  test('applies menuClassName, id, and aria-controls', () => {
    render(
      <Dropdown
        label="With Menu Class"
        menuClassName="my-menu"
        id="dropdown-id"
      >
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    // menuClassName
    expect(screen.getByTestId('dropdown-menu')).toHaveClass('my-menu');
    // id and aria-controls
    const trigger = screen.getByRole('button', { name: /with menu class/i });
    expect(trigger).toHaveAttribute('aria-controls', 'dropdown-id-menu');
    expect(trigger.id).toBe('dropdown-id-trigger');
    expect(screen.getByTestId('dropdown-menu').id).toBe('dropdown-id-menu');
    expect(screen.getByTestId('dropdown-menu')).toHaveAttribute(
      'aria-labelledby',
      'dropdown-id-trigger'
    );
    expect(screen.getByTestId('dropdown-root').id).toBe('dropdown-id');
  });

  test('applies up, right, hoverable, disabled class', () => {
    render(
      <Dropdown label="Modifiers" up right hoverable disabled>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    const root = screen.getByTestId('dropdown-root');
    expect(root).toHaveClass('is-up');
    expect(root).toHaveClass('is-right');
    expect(root).toHaveClass('is-hoverable');
    expect(root).toHaveClass('is-disabled');
    // Disabled: click does nothing
    fireEvent.click(screen.getByRole('button', { name: /modifiers/i }));
    expect(root).not.toHaveClass('is-active');
  });

  test('DropdownItem renders as button', () => {
    render(
      <Dropdown label="As Button">
        <DropdownItem as="button">Button Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('Button Item').tagName.toLowerCase()).toBe(
      'button'
    );
  });

  test('DropdownItem renders as div', () => {
    render(
      <Dropdown label="As Div">
        <DropdownItem as="div">Div Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('Div Item').tagName.toLowerCase()).toBe('div');
  });

  test('Dropdown renders with no children', () => {
    render(<Dropdown label="Empty">{null}</Dropdown>);
    expect(screen.getByTestId('dropdown-root')).toBeInTheDocument();
  });

  test('Dropdown root and menu accept custom className', () => {
    render(
      <Dropdown label="Class" className="root-class" menuClassName="menu-class">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-root')).toHaveClass('root-class');
    expect(screen.getByTestId('dropdown-menu')).toHaveClass('menu-class');
  });

  test('does NOT close when clicking inside the dropdown', async () => {
    render(
      <Dropdown label="Dropdown" closeOnClick={false}>
        <DropdownItem data-testid="inside-item">Item</DropdownItem>
      </Dropdown>
    );
    await userEvent.click(screen.getByRole('button', { name: /dropdown/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    await userEvent.click(screen.getByTestId('inside-item'));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('without an id, the trigger still controls the menu and names it', () => {
    render(
      <Dropdown label="NoID" active>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: 'NoID' });
    const menu = screen.getByRole('menu', { name: 'NoID' });
    expect(menu.id).not.toBe('');
    expect(button).toHaveAttribute('aria-controls', menu.id);
    expect(button.id).not.toBe('');
    expect(menu).toHaveAttribute('aria-labelledby', button.id);
    // The root keeps no id of its own.
    expect(screen.getByTestId('dropdown-root')).not.toHaveAttribute('id');
  });

  test('the menu is named by the trigger label', () => {
    render(
      <Dropdown label="Actions" id="actions" active>
        <DropdownItem as="button">Edit</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByRole('menu', { name: 'Actions' })).toBe(
      screen.getByTestId('dropdown-menu')
    );
  });

  test('Dropdowns without an id get ids of their own', () => {
    render(
      <>
        <Dropdown label="First">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <Dropdown label="Second">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      </>
    );
    const [first, second] = screen.getAllByTestId('dropdown-menu');
    expect(first.id).not.toBe(second.id);
    expect(screen.getByRole('button', { name: 'First' }).id).not.toBe(
      screen.getByRole('button', { name: 'Second' }).id
    );
  });

  test('applies classPrefix when provided via ConfigProvider', () => {
    render(
      <ConfigProvider classPrefix="custom-">
        <Dropdown label="Dropdown with prefix" data-testid="dropdown">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      </ConfigProvider>
    );

    const dropdown = screen.getByTestId('dropdown');
    expect(dropdown).toHaveClass('custom-dropdown');
    expect(dropdown).not.toHaveClass('dropdown');

    const button = screen.getByRole('button', {
      name: /dropdown with prefix/i,
    });
    expect(button).toHaveClass('custom-button');
    expect(button).not.toHaveClass('button');
  });

  describe('ClassPrefix', () => {
    it('applies prefix to classes when provided', () => {
      render(
        <ConfigProvider classPrefix="bulma-">
          <Dropdown label="Test Dropdown" data-testid="dropdown">
            <DropdownItem>Item</DropdownItem>
          </Dropdown>
        </ConfigProvider>
      );
      const dropdown = screen.getByTestId('dropdown');
      expect(dropdown).toHaveClass('bulma-dropdown');

      const button = screen.getByRole('button', { name: /test dropdown/i });
      expect(button).toHaveClass('bulma-button');
    });

    it('uses default classes when no prefix is provided', () => {
      render(
        <Dropdown label="Test Dropdown" data-testid="dropdown">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      );
      const dropdown = screen.getByTestId('dropdown');
      expect(dropdown).toHaveClass('dropdown');

      const button = screen.getByRole('button', { name: /test dropdown/i });
      expect(button).toHaveClass('button');
    });

    it('uses default classes when classPrefix is undefined', () => {
      render(
        <ConfigProvider classPrefix={undefined}>
          <Dropdown label="Test Dropdown" data-testid="dropdown">
            <DropdownItem>Item</DropdownItem>
          </Dropdown>
        </ConfigProvider>
      );
      const dropdown = screen.getByTestId('dropdown');
      expect(dropdown).toHaveClass('dropdown');
    });

    it('applies prefix to both main class and helper classes', () => {
      render(
        <ConfigProvider classPrefix="bulma-">
          <Dropdown label="Test Dropdown" up right m="2" data-testid="dropdown">
            <DropdownItem>Item</DropdownItem>
          </Dropdown>
        </ConfigProvider>
      );
      const dropdown = screen.getByTestId('dropdown');
      expect(dropdown).toHaveClass('bulma-dropdown');
      expect(dropdown).toHaveClass('bulma-is-up');
      expect(dropdown).toHaveClass('bulma-is-right');
      expect(dropdown).toHaveClass('bulma-m-2');
    });

    it('works without prefix', () => {
      render(
        <Dropdown label="Test Dropdown" hoverable data-testid="dropdown">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      );
      const dropdown = screen.getByTestId('dropdown');
      expect(dropdown).toHaveClass('dropdown');
      expect(dropdown).toHaveClass('is-hoverable');
    });
  });

  test('handles activeProp being non-boolean (undefined)', () => {
    render(
      <Dropdown label="Undefined Active" active={undefined}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('handles closeOnClick being explicitly false', () => {
    render(
      <Dropdown label="No Close" closeOnClick={false}>
        <DropdownItem>Item 1</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /no close/i });
    fireEvent.click(button); // open
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    const item = screen.getByText('Item 1');
    fireEvent.click(item); // click item - should not close
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('handles onActiveChange being undefined', () => {
    render(
      <Dropdown label="No Callback">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /no callback/i });
    // Should not throw when onActiveChange is undefined
    expect(() => fireEvent.click(button)).not.toThrow();
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('cleans up event listeners when component unmounts', () => {
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
    const { unmount } = render(
      <Dropdown label="Cleanup Test">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Open the dropdown to trigger the useEffect
    fireEvent.click(screen.getByRole('button', { name: /cleanup test/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // Unmount should trigger cleanup
    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith(
      'mousedown',
      expect.any(Function)
    );
    removeEventListenerSpy.mockRestore();
  });

  test('the menu owns nothing focusable but its items', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>Item 1</DropdownItem>
      </Dropdown>
    );
    const menu = screen.getByRole('menu');
    const content = menu.querySelector('.dropdown-content')!;
    expect(content).not.toHaveAttribute('tabindex');
    Array.from(menu.querySelectorAll('[tabindex]')).forEach(el =>
      expect(el).toHaveAttribute('role', 'menuitem')
    );
  });

  test('a click between items keeps focus in the menu while it stays open', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown label="Menu" closeOnClick={false}>
        <DropdownItem>Item 1</DropdownItem>
        <DropdownDivider />
        <DropdownItem>Item 2</DropdownItem>
      </Dropdown>
    );
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.click(screen.getByRole('separator'));
    const menu = screen.getByRole('menu');
    expect(menu).toHaveFocus();
    // The arrow keys still reach the items from there.
    await user.keyboard('{ArrowDown}');
    expect(screen.getByText('Item 1')).toHaveFocus();
  });

  test('handleMenuClick does nothing when closeOnClick is falsy', () => {
    render(
      <Dropdown label="Menu" closeOnClick={false}>
        <DropdownItem>Item 1</DropdownItem>
      </Dropdown>
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button', { name: /menu/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // Click on the dropdown content area (not the item)
    const dropdownContent = screen
      .getByTestId('dropdown-menu')
      .querySelector('.dropdown-content');
    fireEvent.click(dropdownContent!);

    // Should still be active since closeOnClick is false
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('covers event listener edge case when dropdownRef.current is null', () => {
    const { unmount } = render(
      <Dropdown label="Ref Test">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button', { name: /ref test/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // Simulate clicking outside - this should trigger the event listener path
    fireEvent.mouseDown(document.body);

    // Should close the dropdown
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');

    unmount();
  });

  test('covers useEffect dependency array changes', () => {
    const onActiveChange = vi.fn();
    const { rerender } = render(
      <Dropdown label="Deps Test" onActiveChange={onActiveChange}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button', { name: /deps test/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // Change the onActiveChange callback to trigger useEffect
    const newCallback = vi.fn();
    rerender(
      <Dropdown label="Deps Test" onActiveChange={newCallback}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Dropdown should still be active
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('covers dropdownRef.current contains logic', () => {
    render(
      <Dropdown label="Contains Test">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button', { name: /contains test/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // Click on the dropdown itself (should NOT close)
    const dropdownItem = screen.getByText('Item');
    fireEvent.mouseDown(dropdownItem);
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // Click outside the dropdown (should close)
    fireEvent.mouseDown(document.body);
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('covers cleanup function when effect dependencies change', () => {
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
    const { rerender } = render(
      <Dropdown label="Cleanup Deps">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Open dropdown first
    fireEvent.click(screen.getByRole('button', { name: /cleanup deps/i }));

    // Change active state which should trigger cleanup and re-setup
    rerender(
      <Dropdown label="Cleanup Deps" active={false}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // The removeEventListener should have been called during cleanup
    expect(removeEventListenerSpy).toHaveBeenCalled();
    removeEventListenerSpy.mockRestore();
  });

  test('calls onActiveChange when clicking menu item with closeOnClick=true', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown
        label="Menu Click"
        onActiveChange={onActiveChange}
        closeOnClick={true}
      >
        <DropdownItem>Item 1</DropdownItem>
      </Dropdown>
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button', { name: /menu click/i }));
    expect(onActiveChange).toHaveBeenCalledWith(true);

    // Click menu item - should call onActiveChange with false
    fireEvent.click(screen.getByText('Item 1'));
    expect(onActiveChange).toHaveBeenCalledWith(false);
    expect(onActiveChange).toHaveBeenCalledTimes(2);
  });

  test('handles early return when not active in useEffect', () => {
    render(
      <Dropdown label="Not Active">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Dropdown should not be active initially
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');

    // No event listeners should be attached since dropdown is not active
    // This tests the early return in useEffect when !active
  });

  test('covers outside click with onActiveChange callback', async () => {
    const onActiveChange = vi.fn();
    render(
      <>
        <Dropdown label="Outside Click" onActiveChange={onActiveChange}>
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <button data-testid="outside-button">Outside</button>
      </>
    );

    // Open dropdown
    fireEvent.click(screen.getByRole('button', { name: /outside click/i }));
    expect(onActiveChange).toHaveBeenCalledWith(true);
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    // Click outside element that doesn't contain the dropdown
    fireEvent.mouseDown(screen.getByTestId('outside-button'));

    // Should close and call onActiveChange with false
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    expect(onActiveChange).toHaveBeenCalledWith(false);
    expect(onActiveChange).toHaveBeenCalledTimes(2);
  });

  test('attaches event listener when dropdown becomes active', () => {
    const addEventListenerSpy = vi.spyOn(document, 'addEventListener');

    render(
      <Dropdown label="Listener Attach">
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    // Open dropdown -> should attach mousedown listener
    fireEvent.click(screen.getByRole('button', { name: /listener attach/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    expect(addEventListenerSpy).toHaveBeenCalledWith(
      'mousedown',
      expect.any(Function)
    );

    addEventListenerSpy.mockRestore();
  });

  test('forwards ref to the root dropdown element', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Dropdown label="Ref Forward" ref={ref}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toBe(screen.getByTestId('dropdown-root'));
  });

  test('outside click still closes the dropdown when a ref is forwarded', () => {
    const ref = createRef<HTMLDivElement>();
    const onActiveChange = vi.fn();
    render(
      <>
        <Dropdown
          label="Ref Outside Click"
          onActiveChange={onActiveChange}
          ref={ref}
        >
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <button data-testid="outside-button">Outside</button>
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: /ref outside click/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    fireEvent.mouseDown(screen.getByTestId('outside-button'));

    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  // The cleanup contract is honored identically on React 18 and 19 (the CI
  // matrix), so neither of these branches on React.version.
  test('runs a forwarded callback ref cleanup on unmount instead of calling it with null', () => {
    const calls: (HTMLDivElement | null)[] = [];
    const cleanup = vi.fn();
    const callbackRef = (node: HTMLDivElement | null) => {
      calls.push(node);
      if (!node) return undefined;
      return () => {
        cleanup();
      };
    };

    const { unmount } = render(
      <Dropdown label="Ref Cleanup" ref={callbackRef}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(calls).toEqual([screen.getByTestId('dropdown-root')]);
    expect(cleanup).not.toHaveBeenCalled();

    unmount();

    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(1);
  });

  test('detaches a forwarded callback ref with null when it returns no cleanup', () => {
    const calls: (HTMLDivElement | null)[] = [];
    const callbackRef = (node: HTMLDivElement | null) => {
      calls.push(node);
    };

    const { unmount } = render(
      <Dropdown label="Ref Detach" ref={callbackRef}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );
    expect(calls).toEqual([screen.getByTestId('dropdown-root')]);

    unmount();

    expect(calls[calls.length - 1]).toBeNull();
  });

  test('outside click still closes when the forwarded callback ref is swapped', () => {
    const onActiveChange = vi.fn();
    const seen: (HTMLDivElement | null)[] = [];
    // Both identities return a cleanup, so React 19 detaches via that cleanup
    // rather than a `null` call when the ref is swapped.
    const makeRef = () => (node: HTMLDivElement | null) => {
      seen.push(node);
      if (!node) return undefined;
      return () => {};
    };
    const first = makeRef();
    const second = makeRef();

    const Harness = () => {
      const [swapped, setSwapped] = useState(false);
      return (
        <>
          <Dropdown
            label="Ref Swap"
            onActiveChange={onActiveChange}
            ref={swapped ? second : first}
          >
            <DropdownItem>Item</DropdownItem>
          </Dropdown>
          <button data-testid="swap-button" onClick={() => setSwapped(true)}>
            Swap
          </button>
          <button data-testid="outside-button">Outside</button>
        </>
      );
    };

    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: /ref swap/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');

    fireEvent.click(screen.getByTestId('swap-button'));
    expect(seen[seen.length - 1]).toBe(screen.getByTestId('dropdown-root'));

    fireEvent.mouseDown(screen.getByTestId('outside-button'));

    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  test('executes disabled guard in handleToggle (branch coverage)', () => {
    render(
      <Dropdown label="Disabled Guard" disabled>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
    );

    const button = screen.getByRole('button', {
      name: /disabled guard/i,
    }) as HTMLButtonElement;

    // Ensure the DOM won't block the event, but props.disabled remains true so guard runs
    button.removeAttribute('disabled');
    Object.defineProperty(button, 'disabled', {
      value: false,
      configurable: true,
    });
    fireEvent.click(button);

    // Should remain not active due to the disabled guard path executing
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });
});

// The outside-click listener reads the latest `onActiveChange` when a click
// arrives, so a parent that renders while the menu is open, handing over an
// inline one each time, doesn't take the listener off and put it back. React
// can render between two listeners for one event, and the browser runs
// neither a listener taken off mid-event nor one added mid-event (#1186).
describe('Dropdown while onActiveChange changes', () => {
  const Page = ({
    onActiveChange,
  }: {
    onActiveChange: (active: boolean) => void;
  }) => (
    <>
      <Dropdown label="Menu" onActiveChange={active => onActiveChange(active)}>
        <DropdownItem>Item</DropdownItem>
      </Dropdown>
      <button data-testid="outside">Outside</button>
    </>
  );

  const openMenu = () => {
    fireEvent.click(screen.getByRole('button', { name: /menu/i }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  };

  const mousedownCalls = (spy: MockInstance) =>
    spy.mock.calls.filter(([type]) => type === 'mousedown');

  test('keeps its outside-click listener when the parent renders again', () => {
    const onActiveChange = vi.fn();
    const { rerender } = render(<Page onActiveChange={onActiveChange} />);
    openMenu();
    const addSpy = vi.spyOn(document, 'addEventListener');
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    try {
      rerender(<Page onActiveChange={onActiveChange} />);
      expect(mousedownCalls(addSpy)).toHaveLength(0);
      expect(mousedownCalls(removeSpy)).toHaveLength(0);
    } finally {
      addSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });

  test('calls the onActiveChange of the latest render on a click outside', () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = render(<Page onActiveChange={first} />);
    openMenu();
    rerender(<Page onActiveChange={latest} />);

    fireEvent.mouseDown(screen.getByTestId('outside'));

    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    expect(latest).toHaveBeenCalledWith(false);
    expect(first).not.toHaveBeenCalledWith(false);
  });
});

describe('Dropdown keyboard navigation', () => {
  test('a role of undefined falls back to menuitem and stays reachable', () => {
    const role = undefined as string | undefined;
    render(
      <Dropdown label="Menu">
        <DropdownItem role={role}>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('First')).toHaveAttribute('role', 'menuitem');
    fireEvent.keyDown(screen.getByRole('button', { name: /menu/i }), {
      key: 'ArrowDown',
    });
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('a tabIndex of undefined falls back to 0 and stays focusable', () => {
    // A spread carrying `tabIndex: undefined` used to erase the default, and
    // an anchor with neither an href nor a tabindex cannot take focus.
    const spread: { tabIndex?: number } = { tabIndex: undefined };
    render(
      <Dropdown label="Menu">
        <DropdownItem {...spread}>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('First')).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(screen.getByRole('button', { name: /menu/i }), {
      key: 'ArrowDown',
    });
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('an explicit tabIndex wins over the default', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem tabIndex={-1}>First</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('First')).toHaveAttribute('tabindex', '-1');
  });

  test('Down from an item that turned disabled while focused goes to the item after it', () => {
    const Menu = ({ busy }: { busy?: boolean }) => (
      <Dropdown label="Menu" active>
        <DropdownItem as="button">First</DropdownItem>
        <DropdownItem as="button" aria-disabled={busy || undefined}>
          Second
        </DropdownItem>
        <DropdownItem as="button">Third</DropdownItem>
      </Dropdown>
    );
    const { rerender } = render(<Menu />);
    screen.getByText('Second').focus();
    rerender(<Menu busy />);
    fireEvent.keyDown(screen.getByText('Second'), { key: 'ArrowDown' });
    expect(screen.getByText('Third')).toHaveFocus();
  });

  test('arrow keys reach items given menuitemcheckbox or menuitemradio', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem role="menuitemcheckbox" aria-checked="true">
          Unread
        </DropdownItem>
        <DropdownItem role="menuitemradio" aria-checked="false">
          Newest
        </DropdownItem>
        <DropdownItem>All</DropdownItem>
      </Dropdown>
    );
    expect(screen.getByText('Unread')).toHaveAttribute(
      'role',
      'menuitemcheckbox'
    );
    expect(screen.getByText('Newest')).toHaveAttribute('role', 'menuitemradio');
    fireEvent.keyDown(screen.getByRole('button', { name: /menu/i }), {
      key: 'ArrowDown',
    });
    expect(screen.getByText('Unread')).toHaveFocus();
    const menu = screen.getByRole('menu');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByText('Newest')).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByText('All')).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByText('Unread')).toHaveFocus();
  });

  test('ArrowDown on trigger opens the menu and focuses the first item', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('ArrowUp on trigger opens the menu and focuses the last item', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'ArrowUp' });
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(screen.getByText('Second')).toHaveFocus();
  });

  test('Enter on trigger opens the menu and focuses the first item, then closes on Enter again', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" onActiveChange={onActiveChange}>
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(onActiveChange).toHaveBeenCalledWith(true);
    expect(screen.getByText('First')).toHaveFocus();

    fireEvent.keyDown(button, { key: 'Enter' });
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  test('Space on trigger opens the menu and focuses the first item', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: ' ' });
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('a click the browser dispatched with no pointer behind it opens the menu on the first item, as Enter does', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem disabled>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    // jsdom marks every event it dispatches untrusted, so the trigger's own
    // click handler, which React keeps on the node, gets the event a
    // screen reader's activation can bring: trusted, with detail 0.
    const propsKey = Object.keys(button).find(key =>
      key.startsWith('__reactProps$')
    ) as string;
    // Read on each call, since the handler changes with every render.
    const click = (isTrusted: boolean) =>
      act(() =>
        (
          button as unknown as Record<
            string,
            { onClick: (e: React.MouseEvent<HTMLButtonElement>) => void }
          >
        )[propsKey].onClick({
          detail: 0,
          nativeEvent: { isTrusted },
        } as unknown as React.MouseEvent<HTMLButtonElement>)
      );
    click(true);
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(screen.getByText('Second')).toHaveFocus();
    act(() => button.focus());
    click(true);
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    click(false);
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(button).toHaveFocus();
  });

  test("a script's click opens the menu with focus left where it was", () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    act(() => button.focus());
    // A script's click() has no pointer behind it either (detail 0), but
    // the browser didn't dispatch it, so it moves no focus.
    fireEvent.click(button, { detail: 0 });
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(button).toHaveFocus();
    act(() => button.click());
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    act(() => button.click());
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(button).toHaveFocus();
  });

  test("a pointer's click opens the menu with focus left where it was", () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    act(() => button.focus());
    fireEvent.click(button, { detail: 1 });
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(button).toHaveFocus();
  });

  test("a pointer's click focuses the trigger when the browser did not (WebKit, #3350)", () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    const focusSpy = vi.spyOn(button, 'focus');
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(button, { detail: 1 });
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(button).toHaveFocus();
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    focusSpy.mockRestore();
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('ArrowDown while open moves focus to the first item', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('ArrowUp while open moves focus to the last item', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'ArrowUp' });
    expect(screen.getByText('Second')).toHaveFocus();
  });

  test('Escape on trigger closes the menu', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" active onActiveChange={onActiveChange}>
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  test('Escape on a closed trigger is a no-op', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" onActiveChange={onActiveChange}>
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    fireEvent.keyDown(screen.getByRole('button', { name: /menu/i }), {
      key: 'Escape',
    });
    expect(onActiveChange).not.toHaveBeenCalled();
  });

  test('other keys on trigger do nothing', () => {
    render(
      <Dropdown label="Menu">
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'a' });
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('disabled trigger ignores key presses', () => {
    render(
      <Dropdown label="Menu" disabled>
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('ArrowDown/ArrowUp within the menu move focus and wrap around', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
        <DropdownItem>Third</DropdownItem>
      </Dropdown>
    );
    const first = screen.getByText('First');
    const second = screen.getByText('Second');
    const third = screen.getByText('Third');

    first.focus();
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
      key: 'ArrowDown',
    });
    expect(second).toHaveFocus();

    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
      key: 'ArrowDown',
    });
    expect(third).toHaveFocus();

    // wraps to first
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
      key: 'ArrowDown',
    });
    expect(first).toHaveFocus();

    // wraps backward to last
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
      key: 'ArrowUp',
    });
    expect(third).toHaveFocus();
  });

  test('ArrowDown/ArrowUp within the menu default to an edge item from the menu itself', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    screen.getByTestId('dropdown-menu').focus();
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
      key: 'ArrowDown',
    });
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('ArrowUp within the menu defaults to the last item from the menu itself', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
      </Dropdown>
    );
    screen.getByTestId('dropdown-menu').focus();
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
      key: 'ArrowUp',
    });
    expect(screen.getByText('Second')).toHaveFocus();
  });

  test('ArrowDown on the trigger opening an empty menu does not throw', () => {
    render(<Dropdown label="Menu">{null}</Dropdown>);
    const button = screen.getByRole('button', { name: /menu/i });
    expect(() => fireEvent.keyDown(button, { key: 'ArrowDown' })).not.toThrow();
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('ArrowDown on the trigger of an already-open, empty menu is a no-op', () => {
    render(
      <Dropdown label="Menu" active>
        {null}
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    expect(() => fireEvent.keyDown(button, { key: 'ArrowDown' })).not.toThrow();
  });

  test('ArrowUp on the trigger of an already-open, empty menu is a no-op', () => {
    render(
      <Dropdown label="Menu" active>
        {null}
      </Dropdown>
    );
    const button = screen.getByRole('button', { name: /menu/i });
    expect(() => fireEvent.keyDown(button, { key: 'ArrowUp' })).not.toThrow();
  });

  test('Home and End jump to the first and last item', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
        <DropdownItem>Second</DropdownItem>
        <DropdownItem>Third</DropdownItem>
      </Dropdown>
    );
    const menu = screen.getByTestId('dropdown-menu');
    screen.getByText('Second').focus();
    fireEvent.keyDown(menu, { key: 'End' });
    expect(screen.getByText('Third')).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('Escape within the menu closes it and restores focus to the trigger', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" active onActiveChange={onActiveChange}>
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    const item = screen.getByText('First');
    item.focus();
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
      key: 'Escape',
    });
    expect(onActiveChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('button', { name: /menu/i })).toHaveFocus();
  });

  test('Escape a field in the menu used leaves the menu open', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" active onActiveChange={onActiveChange}>
        <input
          aria-label="Filter"
          onKeyDown={e => {
            if (e.key === 'Escape') e.preventDefault();
          }}
        />
      </Dropdown>
    );
    fireEvent.keyDown(screen.getByLabelText('Filter'), { key: 'Escape' });
    expect(onActiveChange).not.toHaveBeenCalled();
  });

  test('Tab within the menu closes it', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" active onActiveChange={onActiveChange}>
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), { key: 'Tab' });
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  test('Tab at the end of the page closes the menu and leaves the key to the browser', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" active onActiveChange={onActiveChange}>
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    screen.getByText('First').focus();
    const tab = createEvent.keyDown(screen.getByText('First'), { key: 'Tab' });
    fireEvent(screen.getByText('First'), tab);
    expect(onActiveChange).toHaveBeenCalledWith(false);
    // Nothing follows the Dropdown, so there's nowhere to move focus to.
    expect(tab.defaultPrevented).toBe(false);
  });

  test('other keys within the menu do nothing', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
      </Dropdown>
    );
    screen.getByText('First').focus();
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), { key: 'a' });
    expect(screen.getByText('First')).toHaveFocus();
  });

  test('menu keydown is a no-op when there are no menu items', () => {
    render(
      <Dropdown label="Menu" active>
        {null}
      </Dropdown>
    );
    expect(() =>
      fireEvent.keyDown(screen.getByTestId('dropdown-menu'), {
        key: 'ArrowDown',
      })
    ).not.toThrow();
  });

  test('Escape closes the menu even when it has no focusable items', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" active onActiveChange={onActiveChange}>
        {null}
      </Dropdown>
    );
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), { key: 'Escape' });
    expect(onActiveChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('button', { name: /menu/i })).toHaveFocus();
  });

  test('Tab closes the menu when every item is disabled', () => {
    const onActiveChange = vi.fn();
    render(
      <Dropdown label="Menu" active onActiveChange={onActiveChange}>
        <DropdownItem as="button" disabled>
          Disabled
        </DropdownItem>
      </Dropdown>
    );
    fireEvent.keyDown(screen.getByTestId('dropdown-menu'), { key: 'Tab' });
    expect(onActiveChange).toHaveBeenCalledWith(false);
  });

  test('forwards the typed disabled prop to the rendered item element', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem as="button" disabled>
          Disabled
        </DropdownItem>
      </Dropdown>
    );
    const item = screen.getByText('Disabled');
    expect(item.tagName).toBe('BUTTON');
    expect(item).toBeDisabled();
  });

  test('skips disabled items when navigating with arrow keys', () => {
    render(
      <Dropdown label="Menu" active>
        <DropdownItem>First</DropdownItem>
        <DropdownItem as="button" disabled>
          Disabled
        </DropdownItem>
        <DropdownItem>Third</DropdownItem>
      </Dropdown>
    );
    const menu = screen.getByTestId('dropdown-menu');
    screen.getByText('First').focus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByText('Third')).toHaveFocus();
  });

  test('controlled dropdown supports keyboard open and reports via onActiveChange', () => {
    const onActiveChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <Dropdown
          label="Menu"
          active={open}
          onActiveChange={active => {
            setOpen(active);
            onActiveChange(active);
          }}
        >
          <DropdownItem>First</DropdownItem>
        </Dropdown>
      );
    }
    render(<Controlled />);
    const button = screen.getByRole('button', { name: /menu/i });
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(onActiveChange).toHaveBeenCalledWith(true);
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
    expect(screen.getByText('First')).toHaveFocus();
  });
});

describe('Dropdown Tab from an open menu', () => {
  // Closing hides the items as the key arrives, and Firefox then drops focus
  // to the page from one of them, so Dropdown moves focus itself.
  const renderPage = (props: Partial<DropdownProps>) =>
    render(
      <>
        <button>Before</button>
        <Dropdown label="Menu" {...props}>
          <DropdownItem as="button">Rename</DropdownItem>
          <DropdownItem as="button">Move</DropdownItem>
          <DropdownItem as="button">Delete</DropdownItem>
        </Dropdown>
        <button>After</button>
      </>
    );
  const press = (target: Element, shiftKey = false) => {
    const event = createEvent.keyDown(target, { key: 'Tab', shiftKey });
    fireEvent(target, event);
    return event;
  };

  test.each(['Rename', 'Move', 'Delete'])(
    'Tab from %s closes the menu and focuses what follows the Dropdown',
    name => {
      const onActiveChange = vi.fn();
      renderPage({ active: true, onActiveChange });
      screen.getByText(name).focus();
      const tab = press(screen.getByText(name));
      expect(tab.defaultPrevented).toBe(true);
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      expect(onActiveChange).toHaveBeenCalledWith(false);
      expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    }
  );

  test.each(['Rename', 'Move', 'Delete'])(
    'Shift+Tab from %s closes the menu and focuses the trigger',
    name => {
      const onActiveChange = vi.fn();
      renderPage({ active: true, onActiveChange });
      screen.getByText(name).focus();
      const tab = press(screen.getByText(name), true);
      expect(tab.defaultPrevented).toBe(true);
      expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
      expect(onActiveChange).toHaveBeenCalledWith(false);
    }
  );

  test('works the same on a menu opened from the keyboard', async () => {
    const user = userEvent.setup();
    renderPage({});
    screen.getByRole('button', { name: 'Menu' }).focus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByText('Move')).toHaveFocus();
    const tab = press(screen.getByText('Move'));
    expect(tab.defaultPrevented).toBe(true);
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  test('a hoverable menu the pointer shows, not open, leaves Tab to the browser', () => {
    renderPage({ hoverable: true });
    screen.getByText('Move').focus();
    const tab = press(screen.getByText('Move'));
    expect(tab.defaultPrevented).toBe(false);
    expect(screen.getByText('Move')).toHaveFocus();
  });

  test('a Tab something in the menu already used keeps the focus it gave', () => {
    render(
      <>
        <Dropdown label="Menu" active>
          <DropdownItem
            as="button"
            onKeyDown={e => {
              if (e.key === 'Tab') e.preventDefault();
            }}
          >
            Rename
          </DropdownItem>
        </Dropdown>
        <button>After</button>
      </>
    );
    screen.getByText('Rename').focus();
    press(screen.getByText('Rename'));
    expect(screen.getByText('Rename')).toHaveFocus();
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
  });

  describe('inside a Modal', () => {
    const renderInModal = (after: boolean) =>
      render(
        <>
          <Modal active onClose={() => {}}>
            <Modal.Content>
              <button>Modal first</button>
              <Dropdown label="Menu" active>
                <DropdownItem as="button">Rename</DropdownItem>
                <DropdownItem as="button">Move</DropdownItem>
              </Dropdown>
              {after && <button>Modal after</button>}
            </Modal.Content>
          </Modal>
          <button>Page after</button>
        </>
      );

    test('Tab focuses what follows the Dropdown in the modal', () => {
      renderInModal(true);
      screen.getByText('Rename').focus();
      const tab = press(screen.getByText('Rename'));
      expect(tab.defaultPrevented).toBe(true);
      expect(screen.getByRole('button', { name: 'Modal after' })).toHaveFocus();
    });

    test('Tab from the Dropdown at its end wraps to its first stop', () => {
      renderInModal(false);
      screen.getByText('Rename').focus();
      const tab = press(screen.getByText('Rename'));
      expect(tab.defaultPrevented).toBe(true);
      expect(screen.getByRole('button', { name: 'Modal first' })).toHaveFocus();
    });
  });
});

describe('Dropdown item activation', () => {
  // `user-event` plays the browser's own activation as well as the keydown:
  // Enter clicks a <button> or a link with an href, and Space clicks a
  // <button>. A click the menu added on top of those would show up here as a
  // second call, which `fireEvent.keyDown` alone could not reveal.
  const keys = [
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ];

  test.each(keys)(
    '%s activates an anchor item without an href',
    async (_name, key) => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      const onActiveChange = vi.fn();
      render(
        <Dropdown label="Menu" active onActiveChange={onActiveChange}>
          <Dropdown.Item onClick={onClick}>Archive</Dropdown.Item>
        </Dropdown>
      );
      const item = screen.getByText('Archive');
      expect(item.tagName).toBe('A');
      expect(item).not.toHaveAttribute('href');
      item.focus();
      await user.keyboard(key);
      expect(onClick).toHaveBeenCalledTimes(1);
      // Closing follows `closeOnClick`, as it does for a mouse click.
      expect(onActiveChange).toHaveBeenCalledWith(false);
    }
  );

  test.each(keys)('%s activates a div item', async (_name, key) => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="div" onClick={onClick}>
          Archive
        </Dropdown.Item>
      </Dropdown>
    );
    screen.getByText('Archive').focus();
    await user.keyboard(key);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test.each(keys)(
    '%s activates a button item once, leaving it to the browser',
    async (_name, key) => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(
        <Dropdown label="Menu" active>
          <Dropdown.Item as="button" onClick={onClick}>
            Sort
          </Dropdown.Item>
        </Dropdown>
      );
      screen.getByText('Sort').focus();
      await user.keyboard(key);
      expect(onClick).toHaveBeenCalledTimes(1);
    }
  );

  test.each(keys)(
    '%s activates a link with an href once',
    async (_name, key) => {
      const user = userEvent.setup();
      // Prevented so jsdom does not try to navigate.
      const onClick = vi.fn((e: { preventDefault: () => void }) =>
        e.preventDefault()
      );
      render(
        <Dropdown label="Menu" active>
          <Dropdown.Item href="#docs" onClick={onClick}>
            Docs
          </Dropdown.Item>
        </Dropdown>
      );
      screen.getByText('Docs').focus();
      await user.keyboard(key);
      // Enter comes from the browser, which activates a link on its own.
      // Space does not, so the menu supplies that one.
      expect(onClick).toHaveBeenCalledTimes(1);
    }
  );

  test('Space on an item does not scroll the page', () => {
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item>Archive</Dropdown.Item>
        <Dropdown.Item href="#docs" onClick={e => e.preventDefault()}>
          Docs
        </Dropdown.Item>
      </Dropdown>
    );
    for (const name of ['Archive', 'Docs']) {
      const item = screen.getByText(name);
      item.focus();
      const space = createEvent.keyDown(item, { key: ' ' });
      fireEvent(item, space);
      expect(space.defaultPrevented).toBe(true);
    }
  });

  test('keys the browser handles on its own are not prevented', () => {
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="button">Sort</Dropdown.Item>
        <Dropdown.Item href="#docs">Docs</Dropdown.Item>
      </Dropdown>
    );
    const cases: [string, string][] = [
      ['Sort', 'Enter'],
      ['Sort', ' '],
      ['Docs', 'Enter'],
    ];
    for (const [name, key] of cases) {
      const item = screen.getByText(name);
      item.focus();
      const event = createEvent.keyDown(item, { key });
      fireEvent(item, event);
      expect(event.defaultPrevented).toBe(false);
    }
  });

  test('Enter activates without closing when closeOnClick is false', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onActiveChange = vi.fn();
    render(
      <Dropdown
        label="Menu"
        active
        closeOnClick={false}
        onActiveChange={onActiveChange}
      >
        <Dropdown.Item onClick={onClick}>Archive</Dropdown.Item>
      </Dropdown>
    );
    screen.getByText('Archive').focus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onActiveChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  });

  test('Space toggles a menuitemcheckbox item', async () => {
    const user = userEvent.setup();
    function Filter() {
      const [checked, setChecked] = useState(false);
      return (
        <Dropdown label="Menu" active closeOnClick={false}>
          <Dropdown.Item
            role="menuitemcheckbox"
            aria-checked={checked}
            onClick={() => setChecked(c => !c)}
          >
            Unread
          </Dropdown.Item>
        </Dropdown>
      );
    }
    render(<Filter />);
    const item = screen.getByText('Unread');
    item.focus();
    await user.keyboard(' ');
    expect(item).toHaveAttribute('aria-checked', 'true');
  });

  test.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
  ])(
    'a held %s activates once and keeps preventing the default',
    (_name, key) => {
      const onClick = vi.fn();
      render(
        <Dropdown label="Menu" active closeOnClick={false}>
          <Dropdown.Item
            role="menuitemcheckbox"
            aria-checked="false"
            onClick={onClick}
          >
            Unread
          </Dropdown.Item>
        </Dropdown>
      );
      const item = screen.getByText('Unread');
      item.focus();
      fireEvent.keyDown(item, { key });
      // Auto-repeat sends further keydowns with `repeat` set while the key
      // stays down.
      for (let i = 0; i < 3; i++) {
        const held = createEvent.keyDown(item, { key, repeat: true });
        fireEvent(item, held);
        expect(held.defaultPrevented).toBe(true);
      }
      expect(onClick).toHaveBeenCalledTimes(1);
    }
  );

  test('leaves a key alone when a caller handler already prevented it', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item
          onClick={onClick}
          onKeyDown={e => {
            if (e.key === 'Enter') e.preventDefault();
          }}
        >
          Archive
        </Dropdown.Item>
      </Dropdown>
    );
    screen.getByText('Archive').focus();
    await user.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
  });

  test('does not activate a disabled item or anything that is not an item', () => {
    const onClick = vi.fn();
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="div" aria-disabled="true" onClick={onClick}>
          Disabled
        </Dropdown.Item>
        <Dropdown.Item onClick={onClick}>Archive</Dropdown.Item>
      </Dropdown>
    );
    screen.getByText('Disabled').focus();
    fireEvent.keyDown(screen.getByText('Disabled'), { key: 'Enter' });
    // The menu's content wrapper takes focus too, and is not an item.
    const content = screen.getByText('Archive').parentElement as HTMLElement;
    content.focus();
    fireEvent.keyDown(content, { key: ' ' });
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Dropdown focus after an item runs', () => {
  // Closing hides the focused item, and a browser drops focus to the page when
  // that happens. The WAI-ARIA menu button examples hand it back to the
  // trigger instead, the way Escape does here.
  const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByTestId('dropdown-root')).toHaveClass('is-active');
  };

  test.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('%s on an item hands focus back to the trigger', async (_name, key) => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Dropdown label="Menu">
        <Dropdown.Item onClick={onClick}>Archive</Dropdown.Item>
      </Dropdown>
    );
    await openMenu(user);
    screen.getByText('Archive').focus();
    await user.keyboard(key);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  test('Enter on a button item, which the browser activates, does too', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown label="Menu">
        <Dropdown.Item as="button">Sort</Dropdown.Item>
      </Dropdown>
    );
    await openMenu(user);
    screen.getByText('Sort').focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  test('a click on an item hands focus back to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown label="Menu">
        <Dropdown.Item>Archive</Dropdown.Item>
      </Dropdown>
    );
    await openMenu(user);
    await user.click(screen.getByText('Archive'));
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  test('a click between items hands focus back to the trigger too', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown label="Menu">
        <Dropdown.Item>Archive</Dropdown.Item>
        <Dropdown.Divider />
        <Dropdown.Item>Delete</Dropdown.Item>
      </Dropdown>
    );
    await openMenu(user);
    await user.click(screen.getByRole('separator'));
    expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  test('an item that moves focus elsewhere keeps it there', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Dropdown label="Menu">
          <Dropdown.Item
            onClick={() =>
              screen.getByRole('textbox', { name: 'Name' }).focus()
            }
          >
            Rename
          </Dropdown.Item>
        </Dropdown>
        <input aria-label="Name" />
      </>
    );
    await openMenu(user);
    screen.getByText('Rename').focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  test('focus stays on the item while closeOnClick keeps the menu open', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown label="Menu" closeOnClick={false}>
        <Dropdown.Item>Archive</Dropdown.Item>
      </Dropdown>
    );
    await openMenu(user);
    const item = screen.getByText('Archive');
    item.focus();
    await user.keyboard('{Enter}');
    expect(item).toHaveFocus();
  });

  test.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
  ])(
    'a held %s that lands on the trigger does not reopen the menu',
    async (_name, key) => {
      const user = userEvent.setup();
      render(
        <Dropdown label="Menu">
          <Dropdown.Item>Archive</Dropdown.Item>
        </Dropdown>
      );
      await openMenu(user);
      const item = screen.getByText('Archive');
      item.focus();
      fireEvent.keyDown(item, { key });
      const trigger = screen.getByRole('button', { name: 'Menu' });
      expect(trigger).toHaveFocus();
      // Auto-repeat keeps sending keydowns, now to the trigger. The default
      // stays prevented, so the browser does not click the trigger either.
      for (let i = 0; i < 3; i++) {
        const held = createEvent.keyDown(trigger, { key, repeat: true });
        fireEvent(trigger, held);
        expect(held.defaultPrevented).toBe(true);
      }
      expect(screen.getByTestId('dropdown-root')).not.toHaveClass('is-active');
    }
  );
});

describe('Dropdown with a field in its menu', () => {
  // The menu takes any content, so a caller can put a field in it. The menu's
  // keys act only while focus is on the menu or one of its items.
  const onClick = vi.fn();
  const onActiveChange = vi.fn();
  beforeEach(() => {
    onClick.mockClear();
    onActiveChange.mockClear();
  });
  const renderWithField = () =>
    render(
      <Dropdown
        label="Menu"
        active
        closeOnClick={false}
        onActiveChange={onActiveChange}
      >
        <input aria-label="Filter" />
        <Dropdown.Item onClick={onClick}>Archive</Dropdown.Item>
        <Dropdown.Item onClick={onClick}>Delete</Dropdown.Item>
      </Dropdown>
    );
  const field = () => screen.getByRole('textbox', { name: 'Filter' });

  test('the field keeps its arrows, Home, End and the rest of its keys', () => {
    renderWithField();
    field().focus();
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'a', ' ']) {
      const event = createEvent.keyDown(field(), { key });
      fireEvent(field(), event);
      expect(event.defaultPrevented).toBe(false);
      expect(field()).toHaveFocus();
    }
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onClick).not.toHaveBeenCalled();
    expect(onActiveChange).not.toHaveBeenCalled();
  });

  test('Escape in the field still closes the menu and focuses the trigger', () => {
    renderWithField();
    field().focus();
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(onActiveChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus();
  });

  test('Tab in the field still closes the menu and moves focus past the Dropdown', () => {
    renderWithField();
    render(<button>After</button>);
    field().focus();
    const tab = createEvent.keyDown(field(), { key: 'Tab' });
    fireEvent(field(), tab);
    expect(onActiveChange).toHaveBeenCalledWith(false);
    expect(tab.defaultPrevented).toBe(true);
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  test('the arrows move between the items past the field', () => {
    renderWithField();
    screen.getByText('Archive').focus();
    fireEvent.keyDown(screen.getByText('Archive'), { key: 'ArrowUp' });
    expect(screen.getByText('Delete')).toHaveFocus();
    fireEvent.keyDown(screen.getByText('Delete'), { key: 'ArrowDown' });
    expect(screen.getByText('Archive')).toHaveFocus();
  });
});

describe('Dropdown held Enter', () => {
  // The browser clicks a button, and a link with an href, on every Enter
  // keydown, auto-repeats included. `user-event` plays that, and marks the
  // repeats the way a browser does.
  test.each([
    ['button', { as: 'button' as const }],
    ['link', { href: '#docs' }],
  ])('a held Enter runs a %s item once', async (_name, itemProps) => {
    const user = userEvent.setup();
    // Prevented so jsdom does not try to navigate.
    const onClick = vi.fn((e: { preventDefault: () => void }) =>
      e.preventDefault()
    );
    render(
      <Dropdown label="Menu" active closeOnClick={false}>
        <Dropdown.Item {...itemProps} onClick={onClick}>
          Unread
        </Dropdown.Item>
      </Dropdown>
    );
    const item = screen.getByText('Unread');
    item.focus();
    await user.keyboard('{Enter>3/}');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(item).toHaveFocus();
  });
});

describe('Dropdown typeahead', () => {
  // No time passes unless a test advances it, so what is typed adds up to
  // one search until the test says otherwise.
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const press = (key: string) =>
    fireEvent.keyDown(document.activeElement!, { key });
  const item = (name: string) => screen.getByRole('menuitem', { name });

  const Files = () => (
    <Dropdown label="Menu" active>
      <Dropdown.Item>Archive</Dropdown.Item>
      <Dropdown.Item as="button" disabled>
        Delete
      </Dropdown.Item>
      <Dropdown.Item>Download</Dropdown.Item>
      <Dropdown.Item>
        <span aria-hidden="true">content_copy</span> Duplicate
      </Dropdown.Item>
      <Dropdown.Divider />
      <Dropdown.Item>Copy link</Dropdown.Item>
    </Dropdown>
  );

  test('a letter moves to the next item that starts with it, past disabled ones, and cycles', () => {
    render(<Files />);
    item('Archive').focus();
    expect(press('d')).toBe(false);
    expect(item('Download')).toHaveFocus();
    press('d');
    expect(item('Duplicate')).toHaveFocus();
    press('D');
    expect(item('Download')).toHaveFocus();
  });

  test('letters typed in quick succession are one search', () => {
    render(<Files />);
    item('Archive').focus();
    press('d');
    press('u');
    expect(item('Duplicate')).toHaveFocus();
  });

  test('a new search starts once typing pauses', () => {
    render(<Files />);
    item('Archive').focus();
    press('d');
    act(() => {
      vi.advanceTimersByTime(TYPEAHEAD_TIMEOUT);
    });
    press('a');
    expect(item('Archive')).toHaveFocus();
  });

  test('an icon hidden from assistive technology does not take the letter', () => {
    render(<Files />);
    item('Archive').focus();
    press('c');
    expect(item('Copy link')).toHaveFocus();
  });

  test('a new search starts each time the menu opens', () => {
    render(
      <Dropdown label="Menu">
        <Dropdown.Item>Rename</Dropdown.Item>
        <Dropdown.Item>Delete</Dropdown.Item>
        <Dropdown.Item>Remove</Dropdown.Item>
      </Dropdown>
    );
    const trigger = screen.getByRole('button', { name: 'Menu' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(item('Rename')).toHaveFocus();
    press('r');
    expect(item('Remove')).toHaveFocus();
    press('Escape');
    expect(trigger).toHaveFocus();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(item('Rename')).toHaveFocus();
    // Still inside the typeahead window. Carried over, the search would be
    // "rd", which matches nothing.
    press('d');
    expect(item('Delete')).toHaveFocus();
  });
});

describe('Compound components', () => {
  test('Dropdown.Item is the DropdownItem component', () => {
    expect(Dropdown.Item).toBe(DropdownItem);
  });

  test('Dropdown.Divider is the DropdownDivider component', () => {
    expect(Dropdown.Divider).toBe(DropdownDivider);
  });

  test('renders a dropdown through the dot path', () => {
    const { container } = render(
      <Dropdown label="Menu" active>
        <Dropdown.Item>First</Dropdown.Item>
        <Dropdown.Divider />
        <Dropdown.Item>Second</Dropdown.Item>
      </Dropdown>
    );
    expect(container.querySelector('.dropdown')).toBeInTheDocument();
    expect(container.querySelectorAll('.dropdown-item')).toHaveLength(2);
    expect(container.querySelector('.dropdown-divider')).toBeInTheDocument();
  });
});

describe('button form', () => {
  it('does not submit the form it sits in', () => {
    // `<button>` defaults to type="submit"; a sort or filter menu inside a
    // settings form would post it on every item click.
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="button">Sort</Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-item')).toHaveAttribute(
      'type',
      'button'
    );
  });

  it('survives a spread carrying an absent type', () => {
    // React reads `type={undefined}` as "remove the attribute", and a props
    // spread with the key absent is how that arrives. Defaulting before the
    // spread let it erase the guard and restore submit.
    const spread: { type?: 'button' | 'submit' | 'reset' } = {
      type: undefined,
    };
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="button" {...spread}>
          Sort
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-item')).toHaveAttribute(
      'type',
      'button'
    );
  });

  it('lets an explicit type win', () => {
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="button" type="submit">
          Save
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-item')).toHaveAttribute(
      'type',
      'submit'
    );
  });

  it('replaces a type HTML would read as submit with type="button"', () => {
    // The types reject this, but a loose spread or an untyped caller can still
    // deliver it, and HTML treats an invalid button type as submit.
    const loose: object = { type: 'text/html' };
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="button" {...loose}>
          Sort
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-item')).toHaveAttribute(
      'type',
      'button'
    );
  });
});

describe('href routing', () => {
  it('forwards href to the default anchor', () => {
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item href="/x">Link</Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-item')).toHaveAttribute('href', '/x');
  });

  it('withholds every anchor-only attribute, type included, from a div', () => {
    render(
      <Dropdown label="Menu" active>
        {/* @ts-expect-error a div takes no anchor attributes */}
        <Dropdown.Item
          as="div"
          href="/x"
          target="_blank"
          download="f"
          hrefLang="en"
          ping="/p"
          referrerPolicy="no-referrer"
          media="print"
          type="button"
        >
          Static
        </Dropdown.Item>
      </Dropdown>
    );
    const item = screen.getByTestId('dropdown-item');
    // Every attribute the strip set names, and each one supplied above. An
    // assertion for a prop that was never passed proves nothing.
    for (const attr of [
      'href',
      'target',
      'download',
      'hreflang',
      'ping',
      'referrerpolicy',
      'media',
      'type',
    ]) {
      expect(item).not.toHaveAttribute(attr);
    }
  });

  it('withholds a type arriving through a loose spread from a div', () => {
    // The shape #692 reported: a spread the type system cannot see into.
    const props = { type: 'text' } as Record<string, unknown>;
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="div" {...props}>
          Static
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-item')).not.toHaveAttribute('type');
  });

  it('withholds the anchor attributes from a button but keeps its type', () => {
    render(
      <Dropdown label="Menu" active>
        {/* @ts-expect-error a button takes no anchor attributes */}
        <Dropdown.Item
          as="button"
          href="/x"
          target="_blank"
          download="f"
          hrefLang="en"
          ping="/p"
          referrerPolicy="no-referrer"
          media="print"
          type="submit"
        >
          Save
        </Dropdown.Item>
      </Dropdown>
    );
    const item = screen.getByTestId('dropdown-item');
    for (const attr of [
      'href',
      'target',
      'download',
      'hreflang',
      'ping',
      'referrerpolicy',
      'media',
    ]) {
      expect(item).not.toHaveAttribute(attr);
    }
    // `type="submit"` is valid on a <button>, so the button's set keeps it.
    expect(item).toHaveAttribute('type', 'submit');
  });

  it('keeps them on the anchor', () => {
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item href="/x" target="_blank" rel="noreferrer">
          Link
        </Dropdown.Item>
      </Dropdown>
    );
    const item = screen.getByTestId('dropdown-item');
    expect(item).toHaveAttribute('target', '_blank');
    expect(item).toHaveAttribute('rel', 'noreferrer');
  });

  it('withholds href from a non-anchor tag', () => {
    render(
      <Dropdown label="Menu" active>
        {/* A JS consumer can still deliver an href, and `<div href>` is
            invalid HTML, so it must not reach the DOM. */}
        {/* @ts-expect-error a div takes no href */}
        <Dropdown.Item as="div" href="/x">
          Static
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByTestId('dropdown-item')).not.toHaveAttribute('href');
  });
});

describe('the current item', () => {
  it('marks an active item aria-current, so it is more than a color', () => {
    render(
      <Dropdown label="Go to" active>
        <Dropdown.Item href="#inbox" active>
          Inbox
        </Dropdown.Item>
        <Dropdown.Item href="#archive">Archive</Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByRole('menuitem', { current: true })).toHaveTextContent(
      'Inbox'
    );
    expect(screen.getByRole('menuitem', { name: 'Inbox' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(
      screen.getByRole('menuitem', { name: 'Archive' })
    ).not.toHaveAttribute('aria-current');
  });

  it('marks it under every element `as` takes', () => {
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="button" active>
          Button
        </Dropdown.Item>
        <Dropdown.Item as="div" active>
          Div
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByRole('menuitem', { name: 'Button' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    expect(screen.getByRole('menuitem', { name: 'Div' })).toHaveAttribute(
      'aria-current',
      'true'
    );
  });

  it('lets a caller’s own aria-current win, false included', () => {
    render(
      <Dropdown label="Pages" active>
        <Dropdown.Item href="/a" active aria-current="page">
          Page
        </Dropdown.Item>
        {/* An item that says its state with aria-checked, as the TSDoc has it. */}
        <Dropdown.Item
          as="button"
          role="menuitemradio"
          aria-checked
          active
          aria-current={false}
        >
          Off
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByRole('menuitem', { name: 'Page' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    const off = screen.getByRole('menuitemradio', { name: 'Off' });
    expect(off).toHaveClass('is-active');
    expect(off).toHaveAttribute('aria-current', 'false');
  });

  it('lets a caller’s aria-current decide even when it’s undefined', () => {
    const spread: { 'aria-current'?: 'true' } = { 'aria-current': undefined };
    render(
      <Dropdown label="Menu" active>
        <Dropdown.Item as="button" active {...spread}>
          Item
        </Dropdown.Item>
      </Dropdown>
    );
    expect(screen.getByRole('menuitem', { name: 'Item' })).not.toHaveAttribute(
      'aria-current'
    );
  });
});

// Bulma shows a hoverable menu with `.dropdown.is-hoverable:hover`, so the
// class is what jsdom can see: Escape puts the menu away without moving the
// pointer (WCAG 1.4.13) by leaving it off until the pointer leaves.
describe('Escape on a menu the pointer shows', () => {
  const Page = (props: Partial<DropdownProps>) => (
    <>
      <Dropdown label="Hover me" hoverable {...props}>
        <DropdownItem as="button">One</DropdownItem>
        <DropdownItem as="button">Two</DropdownItem>
      </Dropdown>
      <button type="button">Elsewhere</button>
    </>
  );
  const root = () => screen.getByTestId('dropdown-root');
  // jsdom never matches `:hover`, which the Dropdown reads when the key
  // arrives, so the pointer resting on it is its root matching it.
  const point = (over: boolean) => {
    const el = root();
    const own = Element.prototype.matches;
    Object.defineProperty(el, 'matches', {
      configurable: true,
      value: (selector: string) =>
        selector === ':hover' ? over : own.call(el, selector),
    });
    if (!over) fireEvent.pointerLeave(el);
  };
  const escape = (target: Element, init: Partial<KeyboardEventInit> = {}) =>
    fireEvent.keyDown(target, { key: 'Escape', ...init });

  it('puts it away from the page until the pointer leaves, and lets the key go on', () => {
    render(<Page />);
    point(true);
    expect(escape(document.body)).toBe(true);
    expect(root()).not.toHaveClass('is-hoverable');
    point(false);
    expect(root()).toHaveClass('is-hoverable');
  });

  it('puts it away with focus in a field elsewhere, even one that used the key', () => {
    render(<Page />);
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    elsewhere.addEventListener('keydown', e => e.preventDefault());
    point(true);
    escape(elsewhere);
    expect(root()).not.toHaveClass('is-hoverable');
  });

  it('puts it away with focus on the trigger, and uses the key', () => {
    render(<Page />);
    point(true);
    const trigger = screen.getByRole('button', { name: 'Hover me' });
    // Used, so a Modal around the Dropdown waits for the next Escape.
    expect(escape(trigger)).toBe(false);
    expect(root()).not.toHaveClass('is-hoverable');
    // Put away already, the next Escape on the trigger goes on.
    expect(escape(trigger)).toBe(true);
  });

  it('keeps it away once Escape closes a menu opened from the keyboard', () => {
    render(<Page />);
    point(true);
    const trigger = screen.getByRole('button', { name: 'Hover me' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(root()).toHaveClass('is-active');
    escape(screen.getByRole('menuitem', { name: 'One' }));
    expect(root()).not.toHaveClass('is-active');
    expect(root()).not.toHaveClass('is-hoverable');
    expect(trigger).toHaveFocus();
  });

  it('leaves it shown for an Escape a field in the menu used itself', () => {
    render(
      <Dropdown label="Hover me" hoverable closeOnClick={false}>
        <input
          aria-label="Filter"
          onKeyDown={e => {
            if (e.key === 'Escape') e.preventDefault();
          }}
        />
        <DropdownItem as="button">One</DropdownItem>
      </Dropdown>
    );
    point(true);
    escape(screen.getByRole('textbox', { name: 'Filter' }));
    expect(root()).toHaveClass('is-hoverable');
  });

  it('does nothing while the pointer is elsewhere, or for an IME’s Escape', () => {
    render(<Page />);
    point(false);
    escape(document.body);
    escape(screen.getByRole('button', { name: 'Hover me' }));
    expect(root()).toHaveClass('is-hoverable');
    point(true);
    escape(document.body, { isComposing: true });
    // Safari's, which says so through keyCode 229 alone.
    escape(document.body, { keyCode: 229 });
    expect(root()).toHaveClass('is-hoverable');
  });

  it('puts it away under a class prefix', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <Page />
      </ConfigProvider>
    );
    expect(root()).toHaveClass('bestax-is-hoverable');
    point(true);
    escape(document.body);
    expect(root()).not.toHaveClass('bestax-is-hoverable');
    expect(root()).toHaveClass('bestax-dropdown');
  });

  it('runs a caller’s own onPointerLeave too', () => {
    const onPointerLeave = vi.fn();
    render(<Page onPointerLeave={onPointerLeave} />);
    point(true);
    point(false);
    expect(onPointerLeave).toHaveBeenCalledTimes(1);
  });
});

// An icon-only trigger, for a row's "more actions" menu (#2767): the glyph
// alone, as IconButton draws it, with no caret, named by `label` through a
// hidden element. Everything else the trigger does stays as it was.
describe('Dropdown with an icon-only trigger', () => {
  beforeEach(() => resetDevWarnings());

  const renderMenu = (props: Partial<DropdownProps> = {}) =>
    render(
      <>
        <Dropdown icon="ellipsis" label="More actions" {...props}>
          <DropdownItem as="button">Rename</DropdownItem>
          <DropdownItem as="button">Move</DropdownItem>
          <DropdownItem as="button">Delete</DropdownItem>
        </Dropdown>
        <button>After</button>
      </>
    );
  const triggerOf = () => screen.getByRole('button', { name: 'More actions' });

  test('names the trigger and the menu after label, which does not show', () => {
    renderMenu();
    const trigger = triggerOf();
    const menu = screen.getByRole('menu', { hidden: true });
    expect(menu).toHaveAccessibleName('More actions');
    expect(screen.getByText('More actions')).not.toBeVisible();
    expect(trigger).not.toHaveTextContent('More actions');
  });

  test('takes its name from a label of any node with text', () => {
    renderMenu({
      label: (
        <>
          Actions for <strong>report.pdf</strong>
        </>
      ),
    });
    const trigger = screen.getByRole('button', {
      name: 'Actions for report.pdf',
    });
    expect(trigger).toHaveClass('icon-button');
    expect(screen.getByText('report.pdf')).not.toBeVisible();
    expect(screen.getByRole('menu', { hidden: true })).toHaveAccessibleName(
      'Actions for report.pdf'
    );
  });

  test('draws the glyph alone, as IconButton does, with no caret', () => {
    renderMenu();
    const trigger = triggerOf();
    expect(trigger).toHaveClass('button', 'icon-button');
    expect(trigger.children).toHaveLength(1);
    expect(trigger.firstElementChild).toHaveClass('icon');
    expect(trigger.querySelector('.fa-ellipsis')).not.toBeNull();
    expect(
      screen.getByTestId('dropdown-root').querySelector('.fa-angle-down')
    ).toBeNull();
  });

  test.each([
    [
      'an <Icon>',
      <Icon key="icon" name="ellipsis-vertical" />,
      '.fa-ellipsis-vertical',
    ],
    [
      'another node',
      <svg key="svg" data-testid="dots" />,
      '[data-testid=dots]',
    ],
  ])('draws %s as its glyph', (_label, icon, drawn) => {
    renderMenu({ icon });
    const trigger = triggerOf();
    expect(trigger.children).toHaveLength(1);
    expect(trigger.firstElementChild).toHaveClass('icon');
    expect(trigger.firstElementChild!.querySelector(drawn)).not.toBeNull();
    expect(trigger.querySelector('.fa-angle-down')).toBeNull();
  });

  test('draws the same button IconButton draws for the icon', () => {
    renderMenu();
    const { container } = render(
      <IconButton icon="ellipsis" aria-label="Elsewhere" />
    );
    const iconButton = container.querySelector('button')!;
    expect(triggerOf().className).toBe(iconButton.className);
    expect(triggerOf().innerHTML).toBe(iconButton.innerHTML);
  });

  test('keeps the same trigger, and focus on it, when icon changes', () => {
    const page = (icon?: string) => (
      <Dropdown icon={icon} label="Actions">
        <DropdownItem as="button">Rename</DropdownItem>
      </Dropdown>
    );
    const { rerender } = render(page());
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    rerender(page('ellipsis'));
    expect(screen.getByRole('button', { name: 'Actions' })).toBe(trigger);
    expect(trigger).toHaveClass('icon-button');
    expect(trigger).toHaveFocus();
    rerender(page());
    expect(trigger).not.toHaveClass('icon-button');
    expect(trigger).toHaveFocus();
  });

  test('keeps the trigger a menu button, with its ids', () => {
    renderMenu({ id: 'row-7' });
    const trigger = triggerOf();
    const menu = screen.getByRole('menu', { hidden: true });
    expect(trigger).toHaveAttribute('id', 'row-7-trigger');
    expect(trigger).toHaveAttribute('type', 'button');
    expect(trigger).toHaveAttribute('aria-haspopup', 'true');
    expect(trigger).toHaveAttribute('aria-controls', 'row-7-menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-labelledby', 'row-7-label');
    expect(menu).toHaveAttribute('id', 'row-7-menu');
    expect(menu).toHaveAttribute('aria-labelledby', 'row-7-label');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('is disabled with disabled', () => {
    renderMenu({ disabled: true });
    expect(triggerOf()).toHaveClass('icon-button');
    expect(triggerOf()).toBeDisabled();
  });

  test.each([
    ['an empty string', ''],
    ['a blank string', '   '],
    ['null', null],
    ['undefined', undefined],
    ['false', false],
  ])('warns in development, once, about %s as its label', (_label, label) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderMenu({ label });
    renderMenu({ label });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/no accessible name/);
    warn.mockRestore();
  });

  test('warns about nothing with a label that has text', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderMenu();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  test('takes its name from a label node that names itself another way, and warns about nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderMenu({ label: <img src="/img/dots.svg" alt="Row actions" /> });
    expect(screen.getByRole('button', { name: 'Row actions' })).toHaveClass(
      'icon-button'
    );
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  test.each([
    ['unset', undefined],
    ['an empty string', ''],
  ])(
    'shows the label and the caret, as before, with icon %s',
    (_label, icon) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Dropdown id="files" icon={icon} label="Menu">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      );
      const trigger = screen.getByRole('button', { name: 'Menu' });
      expect(trigger).toHaveAttribute('class', 'button');
      expect(trigger).not.toHaveAttribute('aria-labelledby');
      expect(trigger.children).toHaveLength(2);
      expect(trigger.firstElementChild).toHaveTextContent('Menu');
      expect(trigger.querySelector('.icon.is-small .fa-angle-down')).not.toBe(
        null
      );
      expect(screen.getByRole('menu', { hidden: true })).toHaveAttribute(
        'aria-labelledby',
        'files-trigger'
      );
      expect(document.getElementById('files-label')).toBeNull();
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    }
  );

  test('takes the class prefix', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <Dropdown icon="ellipsis" label="More actions">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
      </ConfigProvider>
    );
    expect(triggerOf()).toHaveClass('bestax-button', 'bestax-icon-button');
    expect(triggerOf().parentElement).toHaveClass('bestax-dropdown-trigger');
  });

  // The keys and focus are the trigger's whatever it draws, so each runs on
  // the label and caret trigger too.
  describe.each([
    ['a label and caret', { icon: undefined }],
    ['an icon', { icon: 'ellipsis' }],
  ])('with %s, the keys and focus', (_label, kind) => {
    const open = () => {
      const result = renderMenu(kind);
      expect(triggerOf().classList.contains('icon-button')).toBe(
        kind.icon !== undefined
      );
      return result;
    };

    test('Down and Enter open the menu on its first item, Up on its last', () => {
      const { unmount } = open();
      fireEvent.keyDown(triggerOf(), { key: 'ArrowDown' });
      expect(screen.getByText('Rename')).toHaveFocus();
      unmount();
      const second = open();
      fireEvent.keyDown(triggerOf(), { key: 'Enter' });
      expect(screen.getByText('Rename')).toHaveFocus();
      second.unmount();
      open();
      fireEvent.keyDown(triggerOf(), { key: 'ArrowUp' });
      expect(screen.getByText('Delete')).toHaveFocus();
    });

    test('Escape in the menu closes it and focuses the trigger', () => {
      open();
      fireEvent.keyDown(triggerOf(), { key: 'ArrowDown' });
      fireEvent.keyDown(screen.getByText('Rename'), { key: 'Escape' });
      expect(triggerOf()).toHaveFocus();
      expect(triggerOf()).toHaveAttribute('aria-expanded', 'false');
    });

    test('Tab closes it and moves past the Dropdown, Shift+Tab back to the trigger', () => {
      open();
      fireEvent.keyDown(triggerOf(), { key: 'ArrowDown' });
      fireEvent.keyDown(screen.getByText('Rename'), { key: 'Tab' });
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      expect(triggerOf()).toHaveAttribute('aria-expanded', 'false');
      fireEvent.keyDown(triggerOf(), { key: 'ArrowDown' });
      fireEvent.keyDown(screen.getByText('Rename'), {
        key: 'Tab',
        shiftKey: true,
      });
      expect(triggerOf()).toHaveFocus();
      expect(triggerOf()).toHaveAttribute('aria-expanded', 'false');
    });

    test('running an item closes the menu and hands focus back to the trigger', () => {
      open();
      fireEvent.keyDown(triggerOf(), { key: 'ArrowDown' });
      fireEvent.click(screen.getByText('Move'));
      expect(triggerOf()).toHaveFocus();
      expect(triggerOf()).toHaveAttribute('aria-expanded', 'false');
    });

    test('a press outside closes it', () => {
      open();
      fireEvent.click(triggerOf());
      expect(triggerOf()).toHaveAttribute('aria-expanded', 'true');
      fireEvent.mouseDown(document.body);
      expect(triggerOf()).toHaveAttribute('aria-expanded', 'false');
    });
  });
});
