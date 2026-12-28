/**
 * `ConfigProvider`'s `portalContainer` against each component that portals.
 * Each one resolves its target through `usePortalContainer`, or a popup
 * through `usePopupContainer`, so content it portals without a target of its
 * own lands in the provider's container, and a target it is given still
 * wins. Without a provider, a popup inside a Modal lands in the Modal, which
 * the last block checks for the pickers. `Portal`'s own cases are in
 * `helpers/__tests__/portal.test.tsx`; the components' suites cover where
 * they portal without a provider.
 */
import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { ConfigProvider } from '../helpers/Config';
import { Popover } from '../components/Popover';
import { HoverCard } from '../components/HoverCard';
import { ContextMenu } from '../components/ContextMenu';
import { Modal } from '../components/Modal';
import { Affix } from '../components/Affix';
import { FloatButton } from '../components/FloatButton';
import { FloatButtons } from '../components/FloatButtons';
import { Dialog } from '../components/Dialog';
import { Toast, ToastContainer, toast } from '../components/Toast';
import { Sidebar } from '../components/Sidebar';
import { NotificationContainer, notification } from '../elements/Notification';
import { Button } from '../elements/Button';
import { Combobox } from '../form/Combobox';
import { DateInput } from '../form/DateInput';
import { TimeInput } from '../form/TimeInput';
import { DateTimeInput } from '../form/DateTimeInput';
import { DateRangeInput } from '../form/DateRangeInput';
import { MultiDateInput } from '../form/MultiDateInput';
import { TimeRangeInput } from '../form/TimeRangeInput';
import { DateTimeRangeInput } from '../form/DateTimeRangeInput';
import { ColorInput } from '../form/ColorInput';
import { TreeSelect } from '../form/TreeSelect';
import { Cascader } from '../form/Cascader';

beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) =>
        ({
          matches: false,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => true,
          onchange: null,
        }) as unknown as MediaQueryList,
    });
  }
});

let target: HTMLElement;
let own: HTMLElement;

beforeEach(() => {
  target = document.createElement('section');
  target.id = 'configured';
  own = document.createElement('aside');
  own.id = 'own';
  document.body.append(target, own);
});

afterEach(() => {
  target.remove();
  own.remove();
});

const withDefault = (ui: React.ReactElement) =>
  render(<ConfigProvider portalContainer={target}>{ui}</ConfigProvider>);

describe('HoverCard', () => {
  it('portals its appendToBody card into the portalContainer', () => {
    withDefault(
      <HoverCard
        appendToBody
        defaultOpen
        trigger={<a href="#ada">Ada Lovelace</a>}
      >
        Analytical Engine team
      </HoverCard>
    );
    expect(target).toContainElement(screen.getByText('Analytical Engine team'));
  });
});

describe('ContextMenu', () => {
  it.each([
    ['an element', () => target],
    ['a selector', () => '#configured'],
  ])('portals its menu into the portalContainer, given as %s', (_, make) => {
    render(
      <ConfigProvider portalContainer={make()}>
        <ContextMenu aria-label="Actions" trigger={<div>report.pdf</div>}>
          <ContextMenu.Item>Rename</ContextMenu.Item>
        </ContextMenu>
      </ConfigProvider>
    );
    fireEvent.contextMenu(screen.getByText('report.pdf'));
    expect(target).toContainElement(
      screen.getByRole('menu', { name: 'Actions' })
    );
  });
});

describe('Popover', () => {
  it('portals its appendToBody panel into the portalContainer', () => {
    withDefault(
      <Popover
        appendToBody
        defaultOpen
        ariaLabel="Portaled"
        trigger={<Button>Open</Button>}
      >
        <Popover.Body>Inside the container</Popover.Body>
      </Popover>
    );
    expect(target).toContainElement(
      screen.getByRole('dialog', { name: 'Portaled' })
    );
  });
});

describe('Affix', () => {
  it('portals into the portalContainer when portal is true', () => {
    withDefault(<Affix portal>Help</Affix>);
    expect(target).toContainElement(screen.getByText('Help'));
  });

  it.each([
    ['a selector', () => '#own'],
    ['an element', () => own],
  ])('lets its own portal target, as %s, win', (_, makeTarget) => {
    withDefault(<Affix portal={makeTarget()}>Help</Affix>);
    expect(own).toContainElement(screen.getByText('Help'));
    expect(target).toBeEmptyDOMElement();
  });

  it('still renders in place without portal', () => {
    const { container } = withDefault(<Affix>Help</Affix>);
    expect(container).toContainElement(screen.getByText('Help'));
    expect(target).toBeEmptyDOMElement();
  });
});

describe('FloatButton', () => {
  // Each part portals through Affix, so these check that the prop gets there.
  it.each([
    [
      'FloatButton',
      () => <FloatButton portal aria-label="Help" icon="question" />,
    ],
    [
      'FloatButtons',
      () => (
        <FloatButtons portal>
          <FloatButton aria-label="Help" icon="question" />
        </FloatButtons>
      ),
    ],
    [
      'FloatButton.SpeedDial',
      () => <FloatButton.SpeedDial portal aria-label="Help" icon="question" />,
    ],
  ])('%s portals into the portalContainer when portal is true', (_, ui) => {
    withDefault(ui());
    expect(target).toContainElement(
      screen.getByRole('button', { name: 'Help' })
    );
  });

  it('lets its own portal target win', () => {
    withDefault(
      <FloatButton portal="#own" aria-label="Help" icon="question" />
    );
    expect(own).toContainElement(screen.getByRole('button', { name: 'Help' }));
    expect(target).toBeEmptyDOMElement();
  });
});

describe('Modal', () => {
  it('portals into the portalContainer when portal is true', () => {
    withDefault(
      <Modal active portal modalCardTitle="Settings">
        Body
      </Modal>
    );
    expect(target).toContainElement(screen.getByRole('dialog'));
  });

  it.each([
    ['a selector', () => '#own'],
    ['an element', () => own],
  ])('lets its own portal target, as %s, win', (_, makeTarget) => {
    withDefault(
      <Modal active portal={makeTarget()} modalCardTitle="Settings">
        Body
      </Modal>
    );
    expect(own).toContainElement(screen.getByRole('dialog'));
    expect(target).toBeEmptyDOMElement();
  });

  it('still renders in place without portal', () => {
    const { container } = withDefault(
      <Modal active modalCardTitle="Settings">
        Body
      </Modal>
    );
    expect(container).toContainElement(screen.getByRole('dialog'));
    expect(target).toBeEmptyDOMElement();
  });

  it('keeps focus in the modal when the portalContainer changes while it is open', () => {
    const ui = (container: HTMLElement) => (
      <ConfigProvider portalContainer={container}>
        <Modal active portal modalCardTitle="Settings">
          Body
        </Modal>
      </ConfigProvider>
    );
    const { rerender } = render(ui(target));
    expect(screen.getByRole('dialog')).toContainElement(
      document.activeElement as HTMLElement
    );

    rerender(ui(own));
    const dialog = screen.getByRole('dialog');
    expect(own).toContainElement(dialog);
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it.each([
    ['in place', {}],
    ['with a target of its own', { portal: '#own' }],
  ])(
    'leaves focus where the user put it, %s, when the portalContainer changes',
    (_, props) => {
      const ui = (container?: HTMLElement) => (
        <ConfigProvider portalContainer={container}>
          <Modal active modalCardTitle="Settings" {...props}>
            <input aria-label="Name" />
            <input aria-label="Email" />
          </Modal>
        </ConfigProvider>
      );
      // The ref-callback pattern: no container, then the element.
      const { rerender } = render(ui());
      // It opens on its first control, and the user moves on.
      const email = screen.getByRole('textbox', { name: 'Email' });
      act(() => {
        email.focus();
      });

      rerender(ui(target));
      expect(email).toHaveFocus();
    }
  );

  it('keeps focus in the modal when the portalContainer is an element held in state', () => {
    // The first render has no element yet, so the modal opens in
    // document.body, then moves once the ref callback stores it.
    const App = () => {
      const [overlays, setOverlays] = React.useState<HTMLElement | null>(null);
      return (
        <>
          <ConfigProvider portalContainer={overlays ?? undefined}>
            <Modal active portal modalCardTitle="Settings">
              Body
            </Modal>
          </ConfigProvider>
          <div data-testid="overlays" ref={setOverlays} />
        </>
      );
    };
    render(<App />);
    const dialog = screen.getByRole('dialog');
    expect(screen.getByTestId('overlays')).toContainElement(dialog);
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('portals into a portalContainer inside a shadow root', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const mount = document.createElement('div');
    const overlays = document.createElement('div');
    shadowRoot.append(mount, overlays);
    try {
      render(
        <ConfigProvider portalContainer={overlays}>
          <Modal active portal modalCardTitle="Settings">
            Body
          </Modal>
        </ConfigProvider>,
        { container: mount, baseElement: mount }
      );
      const dialog = overlays.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();
      expect(dialog?.getRootNode()).toBe(shadowRoot);
    } finally {
      host.remove();
    }
  });
});

describe('Dialog', () => {
  it('portals into the portalContainer when portal is true', () => {
    withDefault(<Dialog isOpen portal title="Delete?" message="Sure?" />);
    expect(target).toContainElement(screen.getByText('Sure?'));
  });

  it('lets its own portal target win', () => {
    withDefault(
      <Dialog isOpen portal="#own" title="Delete?" message="Sure?" />
    );
    expect(own).toContainElement(screen.getByText('Sure?'));
    expect(target).toBeEmptyDOMElement();
  });

  it('keeps focus on its own button when the portalContainer changes while it is open', () => {
    const ui = (container: HTMLElement) => (
      <ConfigProvider portalContainer={container}>
        <Dialog isOpen portal title="Delete?" message="Sure?" focusCancel />
      </ConfigProvider>
    );
    const { rerender } = render(ui(target));
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    rerender(ui(own));
    expect(own).toContainElement(screen.getByText('Sure?'));
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('leaves focus where the user put it, in place, when the portalContainer changes', () => {
    const ui = (container?: HTMLElement) => (
      <ConfigProvider portalContainer={container}>
        <Dialog isOpen title="Delete?" message="Sure?" />
      </ConfigProvider>
    );
    const { rerender } = render(ui());
    // It opens on OK, and the user moves to Cancel.
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    act(() => {
      cancel.focus();
    });

    rerender(ui(target));
    expect(cancel).toHaveFocus();
  });
});

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      toast.closeAll();
    });
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('portals into the portalContainer without a container', () => {
    withDefault(<Toast message="Saved" duration={0} />);
    expect(target).toContainElement(screen.getByText('Saved'));
  });

  it.each([
    ['a selector', () => '#own'],
    ['an element', () => own],
  ])('lets its own container, as %s, win', (_, makeContainer) => {
    withDefault(
      <Toast message="Saved" duration={0} container={makeContainer()} />
    );
    expect(own).toContainElement(screen.getByText('Saved'));
    expect(target).toBeEmptyDOMElement();
  });

  it('still renders in place when inline', () => {
    const { container } = withDefault(
      <Toast message="Saved" duration={0} inline />
    );
    expect(container).toContainElement(screen.getByText('Saved'));
    expect(target).toBeEmptyDOMElement();
  });

  it("puts ToastContainer's toasts in the portalContainer", () => {
    withDefault(<ToastContainer />);
    act(() => {
      toast.success('Shown from anywhere');
    });
    expect(target).toContainElement(screen.getByText('Shown from anywhere'));
  });
});

describe('Sidebar', () => {
  it('portals into the portalContainer', () => {
    withDefault(
      <Sidebar isOpen onClose={() => {}} aria-label="Navigation">
        Links
      </Sidebar>
    );
    expect(target).toContainElement(screen.getByText('Links'));
  });

  it('keeps focus in the sidebar when the portalContainer changes while it is open', () => {
    const ui = (container: HTMLElement) => (
      <ConfigProvider portalContainer={container}>
        <Sidebar isOpen onClose={() => {}} aria-label="Navigation">
          <a href="#home">Home</a>
        </Sidebar>
      </ConfigProvider>
    );
    const { rerender } = render(ui(target));
    expect(screen.getByRole('link', { name: 'Home' })).toHaveFocus();

    rerender(ui(own));
    expect(own).toContainElement(screen.getByRole('link', { name: 'Home' }));
    expect(screen.getByRole('link', { name: 'Home' })).toHaveFocus();
  });

  it('leaves focus where the user put it, inline, when the portalContainer changes', () => {
    const ui = (container?: HTMLElement) => (
      <ConfigProvider portalContainer={container}>
        <Sidebar inline isOpen onClose={() => {}} aria-label="Navigation">
          <a href="#home">Home</a>
          <a href="#settings">Settings</a>
        </Sidebar>
      </ConfigProvider>
    );
    const { rerender } = render(ui());
    const settings = screen.getByRole('link', { name: 'Settings' });
    act(() => {
      settings.focus();
    });

    rerender(ui(target));
    expect(settings).toHaveFocus();
  });

  it('still renders in place when inline', () => {
    const { container } = withDefault(
      <Sidebar inline isOpen onClose={() => {}} aria-label="Navigation">
        Links
      </Sidebar>
    );
    expect(container).toContainElement(screen.getByText('Links'));
    expect(target).toBeEmptyDOMElement();
  });
});

describe('NotificationContainer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      notification.closeAll();
    });
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('puts its notifications and its status region in the portalContainer', () => {
    withDefault(<NotificationContainer />);
    act(() => {
      notification.show({ message: 'Uploaded', duration: 0 });
    });
    expect(target).toContainElement(screen.getByText('Uploaded'));
    expect(target).toContainElement(screen.getByRole('status'));
  });
});

describe('Combobox', () => {
  const fruit = (props: { appendToBody?: boolean }) => (
    <Combobox label="Fruit" defaultOpen {...props}>
      <Combobox.Input />
      <Combobox.Menu>
        <Combobox.List>
          <Combobox.Item value="Apple">Apple</Combobox.Item>
        </Combobox.List>
      </Combobox.Menu>
    </Combobox>
  );

  it('portals its appendToBody dropdown into the portalContainer', () => {
    withDefault(fruit({ appendToBody: true }));
    expect(target).toContainElement(screen.getByRole('listbox'));
  });

  it('still renders its dropdown in place without appendToBody', () => {
    const { container } = withDefault(fruit({}));
    expect(container).toContainElement(screen.getByRole('listbox'));
    expect(target).toBeEmptyDOMElement();
  });
});

describe('date and time pickers', () => {
  it.each([
    ['DateInput', <DateInput key="d" appendToBody mobileNative={false} />],
    ['TimeInput', <TimeInput key="t" appendToBody mobileNative={false} />],
    [
      'DateTimeInput',
      <DateTimeInput key="dt" appendToBody mobileNative={false} />,
    ],
  ])(
    '%s portals its appendToBody popover into the portalContainer',
    (_, picker) => {
      withDefault(picker);
      act(() => {
        screen.getByRole('combobox').focus();
      });
      expect(target).toContainElement(screen.getByRole('dialog'));
    }
  );

  it('DateRangeInput portals its appendToBody popover into the portalContainer', () => {
    withDefault(<DateRangeInput appendToBody mobileNative={false} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Start date' }));
    expect(target).toContainElement(screen.getByRole('dialog'));
  });

  it('TimeRangeInput portals its appendToBody popover into the portalContainer', () => {
    withDefault(<TimeRangeInput appendToBody mobileNative={false} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Start time' }));
    expect(target).toContainElement(screen.getByRole('dialog'));
  });

  it('DateTimeRangeInput portals its appendToBody popover into the portalContainer', () => {
    withDefault(<DateTimeRangeInput appendToBody mobileNative={false} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Start date' }));
    expect(target).toContainElement(screen.getByRole('dialog'));
  });
});

describe('picker popovers inside a Modal', () => {
  const pickers: [string, React.ReactElement][] = [
    [
      'DateInput',
      <DateInput key="d" label="Date" appendToBody mobileNative={false} />,
    ],
    [
      'TimeInput',
      <TimeInput key="t" label="Time" appendToBody mobileNative={false} />,
    ],
    [
      'DateTimeInput',
      <DateTimeInput key="dt" label="When" appendToBody mobileNative={false} />,
    ],
    [
      'DateRangeInput',
      <DateRangeInput
        key="dr"
        label="Stay"
        appendToBody
        mobileNative={false}
      />,
    ],
    ['MultiDateInput', <MultiDateInput key="md" label="Days" appendToBody />],
    [
      'TimeRangeInput',
      <TimeRangeInput
        key="tr"
        label="Hours"
        appendToBody
        mobileNative={false}
      />,
    ],
    [
      'DateTimeRangeInput',
      <DateTimeRangeInput
        key="dtr"
        label="Booking"
        appendToBody
        mobileNative={false}
      />,
    ],
    ['ColorInput', <ColorInput key="c" label="Color" appendToBody />],
    [
      'TreeSelect',
      <TreeSelect
        key="ts"
        label="Place"
        data={[{ value: 'here', label: 'Here' }]}
        appendToBody
      />,
    ],
    [
      'Cascader',
      <Cascader
        key="cs"
        label="Place"
        data={[{ value: 'here', label: 'Here' }]}
        appendToBody
      />,
    ],
  ];
  const open = () =>
    fireEvent.keyDown(screen.getAllByRole('combobox')[0], {
      key: 'ArrowDown',
      altKey: true,
    });
  const popover = () => document.querySelector('.picker-popover');

  // Outside the Modal, its `aria-modal` hides the popover from screen
  // readers.
  it.each(pickers)(
    '%s portals its appendToBody popover into it',
    (_, picker) => {
      render(
        <Modal active aria-label="Booking">
          {picker}
        </Modal>
      );
      open();
      expect(popover()?.parentElement).toBe(screen.getByTestId('modal'));
    }
  );

  it.each(pickers)(
    '%s keeps to the portalContainer a ConfigProvider sets',
    (_, picker) => {
      withDefault(
        <Modal active aria-label="Booking">
          {picker}
        </Modal>
      );
      open();
      expect(popover()?.parentElement).toBe(target);
    }
  );
});
