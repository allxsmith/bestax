import type { MockInstance } from 'vitest';
import { Profiler, StrictMode, useState } from 'react';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { createPortal } from 'react-dom';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import {
  Notification,
  NotificationProps,
  NotificationContainer,
  notification,
} from '../Notification';
import { ConfigProvider } from '../../helpers/Config';
import { resetColorDeprecationWarnings } from '../../helpers/colorDeprecations';
import {
  announceDelay,
  announcementLifetime,
} from '../../helpers/statusRegion';
import { focusCheckInterval } from '../../helpers/useDismissTimer';
import {
  ShadowPreview,
  mouseInFromPage,
  mouseOutToPage,
  previewRoot,
} from '../../__tests__/shadowPreview';
import { ToastContainer, toast } from '../../components/Toast';

describe('Notification Component', () => {
  const defaultProps: NotificationProps = {
    children: 'This is a notification',
  };

  test('renders notification with default props', () => {
    render(<Notification {...defaultProps} />);
    const notification = screen.getByText('This is a notification');
    expect(notification).toBeInTheDocument();
    expect(notification.closest('div')).toHaveClass('notification');
    expect(notification.closest('div')).not.toHaveClass('is-light');
    expect(
      screen.queryByLabelText('Close notification')
    ).not.toBeInTheDocument();
  });

  test('applies color class correctly', () => {
    render(<Notification {...defaultProps} color="primary" />);
    const notification = screen
      .getByText('This is a notification')
      .closest('div');
    expect(notification).toHaveClass('notification is-primary');
  });

  test('applies light variant class when isLight is true', () => {
    render(<Notification {...defaultProps} color="info" isLight />);
    const notification = screen
      .getByText('This is a notification')
      .closest('div');
    expect(notification).toHaveClass('notification is-info is-light');
  });

  test('isSoft adds is-soft to the light variant, with or without isLight', () => {
    const { container } = render(
      <>
        <Notification color="info" isSoft />
        <Notification color="info" isSoft isLight />
        <Notification isSoft />
        <Notification color="info" isLight isSoft={false} />
      </>
    );
    expect(Array.from(container.children, el => el.className)).toEqual([
      'notification is-info is-light is-soft',
      'notification is-info is-light is-soft',
      'notification is-light is-soft',
      'notification is-info is-light',
    ]);
    for (const el of container.children)
      expect(el.getAttributeNames()).toEqual(['class']);
  });

  // The light color's class is the same key as isLight's (#1464).
  test('applies is-light for color="light"', () => {
    render(<Notification {...defaultProps} color="light" />);
    const notification = screen
      .getByText('This is a notification')
      .closest('div');
    expect(notification).toHaveClass('notification is-light');
  });

  test('applies is-light once for color="light" with isLight', () => {
    render(<Notification {...defaultProps} color="light" isLight />);
    const notification = screen
      .getByText('This is a notification')
      .closest('div');
    expect(notification?.className).toBe('notification is-light');
  });

  test('renders delete button when hasDelete is true', () => {
    render(<Notification {...defaultProps} hasDelete />);
    const deleteButton = screen.getByLabelText('Close notification');
    expect(deleteButton).toBeInTheDocument();
    expect(deleteButton).toHaveClass('delete');
  });

  // has-delete is what pads the notification's end clear of the button
  // (_notification.scss, held by Notification.styles.test.tsx).
  test('marks a notification with a delete button has-delete', () => {
    render(<Notification {...defaultProps} hasDelete />);
    expect(
      screen.getByText('This is a notification').closest('div')
    ).toHaveClass('notification has-delete');
  });

  test('leaves has-delete off a notification without one', () => {
    render(<Notification {...defaultProps} />);
    expect(
      screen.getByText('This is a notification').closest('div')
    ).not.toHaveClass('has-delete');
  });

  test('renders the delete button with type="button", so it does not submit a form around it', () => {
    render(<Notification {...defaultProps} hasDelete />);
    expect(screen.getByLabelText('Close notification')).toHaveAttribute(
      'type',
      'button'
    );
  });

  test('names the delete button with ariaCloseLabel, for an app in another language', () => {
    render(
      <Notification hasDelete ariaCloseLabel="Fermer la notification">
        Bonjour
      </Notification>
    );
    expect(
      screen.getByRole('button', { name: 'Fermer la notification' })
    ).toBeInTheDocument();
    expect(screen.getByText('Bonjour')).not.toHaveAttribute('ariaCloseLabel');
  });

  test('keeps the delete button named with an empty ariaCloseLabel', () => {
    render(
      <Notification hasDelete ariaCloseLabel="">
        Hello
      </Notification>
    );
    expect(
      screen.getByRole('button', { name: 'Close notification' })
    ).toBeInTheDocument();
  });

  test('calls onDelete when delete button is clicked', () => {
    const onDelete = vi.fn();
    render(<Notification {...defaultProps} hasDelete onDelete={onDelete} />);
    const deleteButton = screen.getByLabelText('Close notification');
    fireEvent.click(deleteButton);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  test('applies Bulma helper classes (e.g., margin)', () => {
    render(<Notification {...defaultProps} m="4" />);
    const notification = screen
      .getByText('This is a notification')
      .closest('div');
    expect(notification).toHaveClass('notification m-4');
  });

  test('applies custom className', () => {
    render(<Notification {...defaultProps} className="custom-notification" />);
    const notification = screen
      .getByText('This is a notification')
      .closest('div');
    expect(notification).toHaveClass('notification custom-notification');
  });

  test('forwards additional HTML attributes', () => {
    render(
      <Notification {...defaultProps} data-testid="custom-notification" />
    );
    const notification = screen.getByTestId('custom-notification');
    expect(notification).toBeInTheDocument();
    expect(notification).toHaveClass('notification');
  });

  describe('ClassPrefix', () => {
    it('applies classPrefix to main class', () => {
      render(
        <ConfigProvider classPrefix="my-prefix-">
          <Notification>Test</Notification>
        </ConfigProvider>
      );
      const notification = screen.getByText('Test').closest('div');
      expect(notification).toHaveClass('my-prefix-notification');
    });

    it('uses default class when no classPrefix provided', () => {
      render(
        <ConfigProvider>
          <Notification>Test</Notification>
        </ConfigProvider>
      );
      const notification = screen.getByText('Test').closest('div');
      expect(notification).toHaveClass('notification');
    });

    it('uses default class when classPrefix is undefined', () => {
      render(
        <ConfigProvider classPrefix={undefined}>
          <Notification>Test</Notification>
        </ConfigProvider>
      );
      const notification = screen.getByText('Test').closest('div');
      expect(notification).toHaveClass('notification');
    });

    it('applies prefix to both main class and helper classes', () => {
      render(
        <ConfigProvider classPrefix="bulma-">
          <Notification color="primary" isLight hasDelete m="2">
            Test Notification
          </Notification>
        </ConfigProvider>
      );

      const notification = screen.getByText('Test Notification').closest('div');
      expect(notification).toHaveClass('bulma-notification');
      expect(notification).toHaveClass('bulma-is-primary');
      expect(notification).toHaveClass('bulma-is-light');
      expect(notification).toHaveClass('bulma-has-delete');
      expect(notification).toHaveClass('bulma-m-2');

      const deleteButton = screen.getByRole('button');
      expect(deleteButton).toHaveClass('bulma-delete');
    });

    it('works without prefix', () => {
      render(
        <Notification color="info" hasDelete p="3">
          Standard Notification
        </Notification>
      );

      const notif = screen.getByText('Standard Notification').closest('div');
      expect(notif).toHaveClass('notification');
      expect(notif).toHaveClass('is-info');
      expect(notif).toHaveClass('p-3');

      const deleteButton = screen.getByRole('button');
      expect(deleteButton).toHaveClass('delete');
    });
  });
});

// Programmatic Notification API tests
vi.useFakeTimers();

describe('Notification Programmatic API', () => {
  afterEach(() => {
    vi.clearAllTimers();
    notification.closeAll();
  });

  describe('notification.show', () => {
    it('returns an id', () => {
      const id = notification.show({ message: 'Test' });
      expect(id).toMatch(/^notification-\d+$/);
    });

    it('renders in NotificationContainer', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'Hello', duration: 0 });
      });
      expect(screen.getByText('Hello')).toBeInTheDocument();
    });

    it('passes isSoft on', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: 'Soft',
          color: 'success',
          isSoft: true,
          duration: 0,
        });
      });
      expect(screen.getByText('Soft').closest('.notification')).toHaveClass(
        'is-success',
        'is-light',
        'is-soft'
      );
    });

    // It renders a Notification with the color, so the light color's class
    // reaches it as it does a Notification of its own (#1464).
    it('renders the light color', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'Light', color: 'light', duration: 0 });
      });
      expect(screen.getByText('Light').closest('.notification')).toHaveClass(
        'is-light'
      );
    });
  });

  describe('announcements', () => {
    // Lets the container write what it announces.
    const waitForAnnouncements = () =>
      act(() => {
        vi.advanceTimersByTime(announceDelay);
      });

    it('keeps a status region in the page from mount, with nothing visible', () => {
      const { container } = render(<NotificationContainer />);

      const status = screen.getByRole('status');
      expect(status).toHaveAttribute('aria-live', 'polite');
      expect(status).toHaveStyle({
        position: 'absolute',
        clip: 'rect(0px, 0px, 0px, 0px)',
      });
      expect(status).toBeEmptyDOMElement();

      // The region is all an empty container adds to the page. There's no
      // alert region: alerts announce themselves.
      expect(
        Array.from(document.body.children).filter(el => el !== container)
      ).toEqual([status]);
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it.each(['success', 'info', 'primary'] as const)(
      'announces a %s notification through the status region',
      color => {
        render(<NotificationContainer />);
        act(() => {
          notification.show({ message: `Msg ${color}`, color, duration: 0 });
        });
        waitForAnnouncements();

        expect(screen.getByRole('status')).toHaveTextContent(
          new RegExp(`^Msg ${color}$`)
        );
        expect(screen.queryByRole('alert')).toBeNull();
      }
    );

    it('announces a notification with no color through the status region', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'Plain', duration: 0 });
      });
      waitForAnnouncements();

      expect(screen.getByRole('status')).toHaveTextContent(/^Plain$/);
    });

    it.each(['warning', 'danger'] as const)(
      'leaves a %s notification to announce itself as an alert',
      color => {
        render(<NotificationContainer />);
        act(() => {
          notification.show({ message: `Msg ${color}`, color, duration: 0 });
        });

        // The alert arrives with its text, in the notification itself.
        const alert = screen.getByRole('alert');
        expect(alert).toHaveAttribute('aria-live', 'assertive');
        expect(alert).toHaveTextContent(new RegExp(`^Msg ${color}$`));
        expect(alert.closest('.notification')).not.toBeNull();

        // And it isn't written anywhere else.
        waitForAnnouncements();
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(screen.getAllByRole('alert')).toEqual([alert]);
      }
    );

    it('writes only the polite ones when they appear together with an alert', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.success('Saved', { duration: 0 });
        notification.warning('Almost full', { duration: 0 });
      });
      waitForAnnouncements();

      expect(screen.getByRole('status')).toHaveTextContent(/^Saved$/);
      expect(screen.getByRole('alert')).toHaveTextContent(/^Almost full$/);
    });

    it('writes the announcement into the region that was already there', () => {
      render(<NotificationContainer />);
      const status = screen.getByRole('status');

      act(() => {
        notification.success('Saved', { duration: 0 });
      });
      // Not in the commit that shows the notification.
      expect(status).toBeEmptyDOMElement();

      waitForAnnouncements();
      expect(screen.getByRole('status')).toBe(status);
      expect(status).toHaveTextContent('Saved');
    });

    it('announces only the message, not the close button', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.success('Saved', { duration: 0 });
        notification.danger('Something went wrong', { duration: 0 });
      });
      waitForAnnouncements();

      for (const [role, text] of [
        ['status', /^Saved$/],
        ['alert', /^Something went wrong$/],
      ] as const) {
        const region = screen.getByRole(role);
        expect(region).toHaveTextContent(text);
        expect(within(region).queryByRole('button')).toBeNull();
      }
      expect(
        screen.getAllByRole('button', { name: 'Close notification' })
      ).toHaveLength(2);
    });

    it('announces the text a message renders, without its markup', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.info(
          <>
            <strong>Draft</strong> saved
          </>,
          { duration: 0 }
        );
      });
      waitForAnnouncements();

      const region = screen.getByRole('status');
      expect(region).toHaveTextContent(/^Draft saved$/);
      expect(region.querySelector('strong')).toBeNull();
    });

    it("announces an image's alt, and leaves out what's hidden from screen readers", () => {
      render(<NotificationContainer />);
      act(() => {
        notification.success(
          <>
            <span aria-hidden="true">✓</span>
            <img src="done.png" alt="Upload complete" />
          </>,
          { duration: 0 }
        );
      });
      waitForAnnouncements();

      expect(screen.getByRole('status')).toHaveTextContent(/^Upload complete$/);
    });

    it('announces each polite notification once, through the region alone', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.success('Once', { duration: 0 });
      });
      waitForAnnouncements();

      // The notification carries no live region of its own, so the region is
      // the only one in the page, and it says it once.
      expect(screen.getAllByRole('status')).toEqual([
        screen.getByRole('status'),
      ]);
      expect(screen.queryByRole('alert')).toBeNull();
      const shown = document.querySelector('.notification')!;
      expect(shown).not.toHaveAttribute('role');
      expect(shown.querySelector('[role], [aria-live]')).toBeNull();
      expect(screen.getByRole('status').children).toHaveLength(1);
      const first = screen.getByRole('status').firstElementChild;

      // A later notification is added as a node of its own, and the first one
      // stays as it was for the rest of its time in the region.
      act(() => {
        notification.info('Next', { duration: 0 });
      });
      waitForAnnouncements();
      const status = screen.getByRole('status');
      expect(Array.from(status.children, el => el.textContent)).toEqual([
        'Once',
        'Next',
      ]);
      expect(status.firstElementChild).toBe(first);
    });

    it('clears an announcement after a moment, leaving the notification', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.success('Stays up', { indefinite: true });
      });
      waitForAnnouncements();
      expect(screen.getByRole('status')).toHaveTextContent('Stays up');

      act(() => {
        vi.advanceTimersByTime(announcementLifetime);
      });

      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      expect(document.querySelector('.notification')).toHaveTextContent(
        'Stays up'
      );
    });

    it('announces the next queued notification when it appears', () => {
      render(<NotificationContainer />);
      let first = '';
      act(() => {
        first = notification.show({ message: 'Q1', duration: 0, queue: true });
        notification.show({ message: 'Q2', duration: 0, queue: true });
      });
      waitForAnnouncements();
      expect(screen.getByRole('status')).toHaveTextContent(/^Q1$/);

      act(() => {
        notification.close(first);
      });
      waitForAnnouncements();
      // Q1 closed after its announcement was written, so it keeps the rest of
      // its time in the region beside Q2.
      expect(
        Array.from(screen.getByRole('status').children, el => el.textContent)
      ).toEqual(['Q1', 'Q2']);
    });

    it('keeps an announcement for its whole lifetime after its notification closes', () => {
      // The pattern the programmatic API shows: an indefinite notification
      // while something runs, closed and followed by the result.
      render(<NotificationContainer />);
      let uploading = '';
      act(() => {
        uploading = notification.show({
          message: 'Uploading…',
          indefinite: true,
        });
      });
      waitForAnnouncements();
      act(() => {
        vi.advanceTimersByTime(50);
      });

      act(() => {
        notification.close(uploading);
        notification.success('Saved!', { duration: 0 });
      });
      expect(screen.getByRole('status')).toHaveTextContent(/^Uploading…$/);

      waitForAnnouncements();
      expect(
        Array.from(screen.getByRole('status').children, el => el.textContent)
      ).toEqual(['Uploading…', 'Saved!']);

      // Each leaves when its own lifetime is up.
      act(() => {
        vi.advanceTimersByTime(announcementLifetime - announceDelay - 50);
      });
      expect(screen.getByRole('status')).toHaveTextContent(/^Saved!$/);
    });

    it("doesn't announce a notification that closes before its announcement is due", () => {
      render(<NotificationContainer />);
      let id = '';
      act(() => {
        id = notification.success('Gone', { duration: 0 });
      });
      expect(document.querySelector('.notification')).toHaveTextContent('Gone');

      act(() => {
        notification.close(id);
      });
      waitForAnnouncements();

      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('keeps the lines of a block-level message apart', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.info(
          <>
            <p>Upload complete</p>
            <p>3 files added</p>
          </>,
          { duration: 0 }
        );
      });
      waitForAnnouncements();

      expect(screen.getByRole('status')).toHaveTextContent(
        /^Upload complete 3 files added$/
      );
    });

    it('announces notifications at different positions together', () => {
      render(<NotificationContainer position="top-right" />);
      act(() => {
        notification.show({ message: 'Here', duration: 0 });
        notification.info('There', { position: 'bottom-left', duration: 0 });
      });
      waitForAnnouncements();

      expect(
        Array.from(screen.getByRole('status').children).map(
          el => el.textContent
        )
      ).toEqual(['Here', 'There']);
    });

    it('keeps its region in place while stacks come and go', () => {
      render(<NotificationContainer />);
      const status = screen.getByRole('status');

      act(() => {
        notification.show({ message: 'Top', duration: 0 });
        notification.show({ message: 'Bottom', position: 'bottom' });
      });
      act(() => {
        notification.closeAll();
      });

      expect(screen.getByRole('status')).toBe(status);
    });

    it('hides the region with no stylesheet, whatever the class prefix', () => {
      // No CSS is loaded here, Bulma's helpers included, and the region
      // doesn't rely on any.
      expect(document.styleSheets).toHaveLength(0);
      render(
        <ConfigProvider classPrefix="bestax-">
          <NotificationContainer />
        </ConfigProvider>
      );
      act(() => {
        notification.success('Hidden copy', { duration: 0 });
      });
      waitForAnnouncements();

      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('Hidden copy');
      expect(status).not.toHaveAttribute('class');
      expect(status).toHaveStyle({
        position: 'absolute',
        width: '1px',
        height: '1px',
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0px, 0px, 0px, 0px)',
        'clip-path': 'inset(50%)',
        'white-space': 'nowrap',
      });
    });

    it("leaves getByRole('alert') to a toast shown beside it", () => {
      // Without an alert region of its own, a container with no danger or
      // warning notification showing adds no alert to the page, so a toast's
      // alert is the only one.
      render(
        <>
          <NotificationContainer />
          <ToastContainer />
        </>
      );
      act(() => {
        notification.success('Saved', { duration: 0 });
        toast.info('Synced', { duration: 0 });
      });
      waitForAnnouncements();

      expect(screen.getByRole('alert')).toHaveClass('toast');
      expect(screen.getByRole('alert')).toHaveTextContent('Synced');

      act(() => {
        toast.closeAll();
      });
    });
  });

  describe('ariaCloseLabel', () => {
    it("names a programmatic notification's close button", () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: 'Enregistré',
          ariaCloseLabel: 'Fermer',
          duration: 0,
        });
      });
      expect(
        screen.getByRole('button', { name: 'Fermer' })
      ).toBeInTheDocument();
    });
  });

  describe('notification.success', () => {
    it('creates a success notification', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.success('Success!');
      });
      expect(screen.getByText('Success!')).toBeInTheDocument();
      const notif = screen.getByText('Success!').closest('.notification');
      expect(notif).toHaveClass('is-success');
    });
  });

  describe('notification.danger', () => {
    it('creates a danger notification', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.danger('Error!');
      });
      expect(screen.getByText('Error!')).toBeInTheDocument();
      const notif = screen.getByText('Error!').closest('.notification');
      expect(notif).toHaveClass('is-danger');
    });
  });

  describe('notification.warning', () => {
    it('creates a warning notification', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.warning('Warning!');
      });
      const notif = screen.getByText('Warning!').closest('.notification');
      expect(notif).toHaveClass('is-warning');
    });
  });

  describe('notification.info', () => {
    it('creates an info notification', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.info('Info!');
      });
      const notif = screen.getByText('Info!').closest('.notification');
      expect(notif).toHaveClass('is-info');
    });
  });

  describe('notification.close', () => {
    it('closes a specific notification', () => {
      render(<NotificationContainer />);
      let id: string;
      act(() => {
        id = notification.show({ message: 'Close me', duration: 0 });
      });
      expect(screen.getByText('Close me')).toBeInTheDocument();

      act(() => {
        notification.close(id!);
      });
      expect(screen.queryByText('Close me')).not.toBeInTheDocument();
    });
  });

  describe('notification.closeAll', () => {
    it('closes all notifications', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'One', duration: 0 });
        notification.show({ message: 'Two', duration: 0 });
      });

      act(() => {
        notification.closeAll();
      });
      expect(screen.queryByText('One')).not.toBeInTheDocument();
      expect(screen.queryByText('Two')).not.toBeInTheDocument();
    });
  });

  describe('auto-close', () => {
    it('auto-closes after duration', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'Auto', duration: 3000 });
      });
      expect(screen.getByText('Auto')).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(screen.queryByText('Auto')).not.toBeInTheDocument();
    });

    it('stays open when indefinite', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: 'Stay',
          indefinite: true,
          duration: 1000,
        });
      });

      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByText('Stay')).toBeInTheDocument();
    });
  });

  describe('queue', () => {
    it('shows one queued notification at a time', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'Q1', duration: 0, queue: true });
        notification.show({ message: 'Q2', duration: 0, queue: true });
      });

      expect(screen.getByText('Q1')).toBeInTheDocument();
      expect(screen.queryByText('Q2')).not.toBeInTheDocument();
    });

    it('shows next queued after current closes', () => {
      render(<NotificationContainer />);
      let id: string;
      act(() => {
        id = notification.show({ message: 'Q1', duration: 0, queue: true });
        notification.show({ message: 'Q2', duration: 0, queue: true });
      });

      act(() => {
        notification.close(id!);
      });

      expect(screen.queryByText('Q1')).not.toBeInTheDocument();
      expect(screen.getByText('Q2')).toBeInTheDocument();
    });

    it('removes a waiting notification from the queue when closed by id', () => {
      render(<NotificationContainer />);
      let id1: string;
      let id2: string;
      act(() => {
        id1 = notification.show({ message: 'Q1', duration: 0, queue: true });
        id2 = notification.show({ message: 'Q2', duration: 0, queue: true });
        notification.show({ message: 'Q3', duration: 0, queue: true });
      });

      expect(screen.getByText('Q1')).toBeInTheDocument();

      // Close the second notification while it is still waiting in the queue
      // (it is not the currently-displayed one).
      act(() => {
        notification.close(id2!);
      });
      expect(screen.getByText('Q1')).toBeInTheDocument();

      // When the current one closes, the already-closed entry is skipped.
      act(() => {
        notification.close(id1!);
      });
      expect(screen.queryByText('Q2')).not.toBeInTheDocument();
      expect(screen.getByText('Q3')).toBeInTheDocument();
    });
  });

  describe('subscribe', () => {
    it('notifies subscribers', () => {
      const listener = vi.fn();
      const unsubscribe = notification.subscribe(listener);

      act(() => {
        notification.show({ message: 'Sub test' });
      });

      expect(listener).toHaveBeenCalled();
      unsubscribe();
    });

    it('returns unsubscribe function', () => {
      const listener = vi.fn();
      const unsubscribe = notification.subscribe(listener);
      unsubscribe();

      act(() => {
        notification.show({ message: 'No notify' });
      });

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('delete button', () => {
    it('renders delete button by default', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'With delete', duration: 0 });
      });

      expect(screen.getByLabelText('Close notification')).toBeInTheDocument();
      expect(
        screen.getByText('With delete').closest('.notification')
      ).toHaveClass('has-delete');
    });

    it('closes when delete button is clicked', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'Deletable', duration: 0 });
      });

      fireEvent.click(screen.getByLabelText('Close notification'));
      expect(screen.queryByText('Deletable')).not.toBeInTheDocument();
    });

    it('hides delete button when hasDelete is false', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: 'No delete',
          duration: 0,
          hasDelete: false,
        });
      });

      expect(
        screen.queryByLabelText('Close notification')
      ).not.toBeInTheDocument();
      expect(
        screen.getByText('No delete').closest('.notification')
      ).not.toHaveClass('has-delete');
    });
  });

  describe('pauseOnHover', () => {
    it('pauses auto-dismiss timer when mouse enters and resumes on leave', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: 'Hoverable',
          duration: 3000,
          pauseOnHover: true,
        });
      });

      const notif = screen.getByText('Hoverable').closest('.notification')!;
      expect(notif).toBeInTheDocument();

      // Hover before timer fires — pauses the timer
      act(() => {
        fireEvent.mouseEnter(notif);
      });

      // Advance well past the duration; should still be present (paused)
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByText('Hoverable')).toBeInTheDocument();

      // Leave triggers a fresh timer
      act(() => {
        fireEvent.mouseLeave(notif);
      });

      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(screen.queryByText('Hoverable')).not.toBeInTheDocument();
    });

    it('renders container at bottom-left position', () => {
      render(<NotificationContainer position="bottom-left" />);
      act(() => {
        notification.show({ message: 'BL', duration: 0 });
      });
      expect(screen.getByText('BL')).toBeInTheDocument();
    });

    it('renders container at top-center position', () => {
      render(<NotificationContainer position="top" />);
      act(() => {
        notification.show({ message: 'TC', duration: 0 });
      });
      expect(screen.getByText('TC')).toBeInTheDocument();
    });

    it('renders container at bottom-center position', () => {
      render(<NotificationContainer position="bottom" />);
      act(() => {
        notification.show({ message: 'BC', duration: 0 });
      });
      expect(screen.getByText('BC')).toBeInTheDocument();
    });

    it('does not pause auto-dismiss when pauseOnHover is false', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: 'NoPause',
          duration: 3000,
          pauseOnHover: false,
        });
      });

      const notif = screen.getByText('NoPause').closest('.notification')!;
      expect(notif).toBeInTheDocument();

      // Mouse enter and leave should NOT toggle pause
      act(() => {
        fireEvent.mouseEnter(notif);
        fireEvent.mouseLeave(notif);
      });

      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(screen.queryByText('NoPause')).not.toBeInTheDocument();
    });

    // A pointer that came onto a notification in a shadow root from the page
    // around it didn't pause it (#2316), as with Carousel (#2309). The
    // browser's mouseout on the page names only the shadow host, so React
    // made no enter for the notification.
    it('waits while a pointer that came from the page around its shadow root is over it, and closes once it leaves', () => {
      render(
        <ShadowPreview>
          <NotificationContainer />
        </ShadowPreview>
      );
      act(() => {
        notification.show({ message: 'Hoverable', duration: 3000 });
      });
      const notif = () => previewRoot().querySelector('.notification')!;
      mouseInFromPage(notif());
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(notif()).not.toBeNull();

      mouseOutToPage(notif());
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(previewRoot().querySelector('.notification')).toBeNull();
    });
  });

  // Someone using a notification's close button, or a link or button in its
  // message, keeps it while focus is there, as a pointer over it does with
  // pauseOnHover.
  describe('while focus is inside', () => {
    const isShowing = (text: string) =>
      Array.from(document.querySelectorAll('.notification')).some(
        notif => notif.textContent === text
      );

    // Advances the clock a check at a time, letting React render between
    // steps, so a timer that changes state mid-wait runs as it would live.
    const waitInSteps = (ms: number) => {
      for (let waited = 0; waited < ms; waited += focusCheckInterval) {
        act(() => {
          vi.advanceTimersByTime(focusCheckInterval);
        });
      }
    };

    // Runs the next check of where focus is.
    const runFocusCheck = () =>
      act(() => {
        vi.advanceTimersByTime(focusCheckInterval);
      });

    // Expects the notification to close exactly a whole duration from now.
    const expectClosesAfter = (text: string, duration: number) => {
      act(() => {
        vi.advanceTimersByTime(duration - 1);
      });
      expect(isShowing(text)).toBe(true);
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(isShowing(text)).toBe(false);
    };

    // A link that takes itself off the page when clicked, taking focus with
    // it, with no blur.
    const VanishingLink = () => {
      const [shown, setShown] = useState(true);
      return shown ? (
        <a href="#undo" onClick={() => setShown(false)}>
          Undo
        </a>
      ) : (
        <>Undone</>
      );
    };

    it('waits, whatever pauseOnHover says', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: 'Saved',
          duration: 3000,
          pauseOnHover: false,
        });
      });

      act(() => {
        screen.getByRole('button', { name: 'Close notification' }).focus();
      });
      waitInSteps(10000);
      expect(isShowing('Saved')).toBe(true);
    });

    it('keeps waiting while focus moves inside it', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({
          message: (
            <>
              Saved. <a href="#details">Details</a>
            </>
          ),
          duration: 3000,
        });
      });

      act(() => {
        screen.getByRole('button', { name: 'Close notification' }).focus();
      });
      waitInSteps(2000);
      act(() => {
        screen.getByRole('link', { name: 'Details' }).focus();
      });
      waitInSteps(10000);
      expect(isShowing('Saved. Details')).toBe(true);
    });

    it('gets its whole duration again once focus leaves', () => {
      render(
        <>
          <button>Save</button>
          <NotificationContainer />
        </>
      );
      act(() => {
        notification.show({ message: 'Saved', duration: 3000 });
      });

      act(() => {
        screen.getByRole('button', { name: 'Close notification' }).focus();
      });
      waitInSteps(10000);
      act(() => {
        screen.getByRole('button', { name: 'Save' }).focus();
      });
      runFocusCheck();
      expectClosesAfter('Saved', 3000);
    });

    it('gets its whole duration again when focus goes with the element that had it', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: <VanishingLink />, duration: 3000 });
      });

      const link = screen.getByRole('link', { name: 'Undo' });
      act(() => {
        link.focus();
      });
      waitInSteps(2000);
      act(() => {
        fireEvent.click(link);
      });
      expect(document.activeElement).toBe(document.body);
      runFocusCheck();
      expectClosesAfter('Undone', 3000);
    });

    it('keeps waiting while the window loses focus, which leaves focus where it was', () => {
      render(<NotificationContainer />);
      act(() => {
        notification.show({ message: 'Saved', duration: 3000 });
      });

      const close = screen.getByRole('button', { name: 'Close notification' });
      act(() => {
        close.focus();
      });
      // What switching tabs or apps fires: a blur with nowhere it went to.
      act(() => {
        fireEvent.focusOut(close, { relatedTarget: null });
        fireEvent.blur(close, { relatedTarget: null });
      });
      expect(document.activeElement).toBe(close);
      waitInSteps(10000);
      expect(isShowing('Saved')).toBe(true);
    });

    it('counts focus in a popup its message portals elsewhere as inside', () => {
      const PortaledButton = () =>
        createPortal(<button>Choose</button>, document.body);
      render(
        <>
          <button>Save</button>
          <NotificationContainer />
        </>
      );
      act(() => {
        notification.show({
          message: (
            <>
              Pick one <PortaledButton />
            </>
          ),
          duration: 3000,
        });
      });

      act(() => {
        screen.getByRole('button', { name: 'Close notification' }).focus();
      });
      waitInSteps(2000);
      act(() => {
        screen.getByRole('button', { name: 'Choose' }).focus();
      });
      waitInSteps(10000);
      expect(isShowing('Pick one ')).toBe(true);

      act(() => {
        screen.getByRole('button', { name: 'Save' }).focus();
      });
      runFocusCheck();
      expectClosesAfter('Pick one ', 3000);
    });
  });
});

// Closing a notification that holds focus hands focus on, rather than
// dropping it to the page (#1842).
describe('Focus when a notification closes', () => {
  afterEach(() => {
    vi.clearAllTimers();
    act(() => {
      notification.closeAll();
    });
  });

  const closeButtons = () =>
    screen.getAllByRole('button', { name: 'Close notification' });

  it("moves focus to the next notification's close button in the stack", () => {
    render(<NotificationContainer />);
    act(() => {
      notification.show({ message: 'One', indefinite: true });
      notification.show({ message: 'Two', indefinite: true });
    });
    const [first, second] = closeButtons();
    act(() => {
      first.focus();
    });
    act(() => {
      fireEvent.click(first);
    });
    expect(screen.queryByText('One')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(second);
  });

  it('moves focus to the one before when the last in the stack closes', () => {
    render(<NotificationContainer />);
    act(() => {
      notification.show({ message: 'One', indefinite: true });
      notification.show({ message: 'Two', indefinite: true });
    });
    const [first, second] = closeButtons();
    act(() => {
      second.focus();
    });
    act(() => {
      fireEvent.click(second);
    });
    expect(document.activeElement).toBe(first);
  });

  it('hands focus back to where it came from once none is left beside it', () => {
    render(
      <>
        <button>Save</button>
        <NotificationContainer />
      </>
    );
    act(() => {
      notification.show({ message: 'One', indefinite: true });
      notification.show({ message: 'Two', indefinite: true });
    });
    const save = screen.getByRole('button', { name: 'Save' });
    act(() => {
      save.focus();
    });
    act(() => {
      closeButtons()[0].focus();
    });
    act(() => {
      fireEvent.click(closeButtons()[0]);
    });
    // Focus moved on to Two's close button, which keeps where it came from.
    act(() => {
      fireEvent.click(closeButtons()[0]);
    });
    expect(document.activeElement).toBe(save);
  });

  it('moves focus when the app closes the notification that holds it', () => {
    render(
      <>
        <button>Save</button>
        <NotificationContainer />
      </>
    );
    let id = '';
    act(() => {
      id = notification.show({
        message: <a href="#details">Details</a>,
        indefinite: true,
      });
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      screen.getByRole('link', { name: 'Details' }).focus();
    });
    act(() => {
      notification.close(id);
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Save' })
    );
  });

  it('leaves focus that is somewhere else where it is', () => {
    render(
      <>
        <button>Save</button>
        <button>Cancel</button>
        <NotificationContainer />
      </>
    );
    let id = '';
    act(() => {
      id = notification.show({ message: 'One', indefinite: true });
      notification.show({ message: 'Two', indefinite: true });
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      closeButtons()[0].focus();
    });
    act(() => {
      screen.getByRole('button', { name: 'Cancel' }).focus();
    });
    act(() => {
      notification.close(id);
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Cancel' })
    );
  });

  it('keeps where focus came from when it comes back with nowhere it came from', () => {
    render(
      <>
        <button>Save</button>
        <NotificationContainer />
      </>
    );
    act(() => {
      notification.show({ message: 'One', indefinite: true });
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      closeButtons()[0].focus();
    });
    // The window loses focus and gets it back, which comes from nowhere.
    act(() => {
      closeButtons()[0].blur();
    });
    act(() => {
      closeButtons()[0].focus();
    });
    act(() => {
      fireEvent.click(closeButtons()[0]);
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Save' })
    );
  });

  it('has nowhere to go back to once focus went to the page itself', () => {
    render(
      <>
        <button>Save</button>
        <NotificationContainer />
      </>
    );
    act(() => {
      notification.show({ message: 'One', indefinite: true });
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    // A click on the page's background sends focus to the page itself.
    act(() => {
      screen.getByRole('button', { name: 'Save' }).blur();
    });
    act(() => {
      closeButtons()[0].focus();
    });
    act(() => {
      fireEvent.click(closeButtons()[0]);
    });
    expect(document.activeElement).toBe(document.body);
  });

  it('takes where focus came from anew when it comes in from somewhere else', () => {
    render(
      <>
        <button>Save</button>
        <button>Cancel</button>
        <NotificationContainer />
      </>
    );
    act(() => {
      notification.show({ message: 'One', indefinite: true });
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      closeButtons()[0].focus();
    });
    act(() => {
      screen.getByRole('button', { name: 'Cancel' }).focus();
    });
    act(() => {
      closeButtons()[0].focus();
    });
    act(() => {
      fireEvent.click(closeButtons()[0]);
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Cancel' })
    );
  });

  it('gives the notification focus moves on to its whole duration once focus leaves it', () => {
    render(
      <>
        <button>Save</button>
        <NotificationContainer />
      </>
    );
    act(() => {
      notification.show({ message: 'One', duration: 3000 });
      notification.show({ message: 'Two', duration: 3000 });
    });
    const [first, second] = closeButtons();
    act(() => {
      first.focus();
    });
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    act(() => {
      fireEvent.click(first);
    });
    expect(document.activeElement).toBe(second);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      vi.advanceTimersByTime(focusCheckInterval);
    });
    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(screen.getByText('Two')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Two')).not.toBeInTheDocument();
  });

  it('holds the notification focus moves on to, though no focus event announced it', () => {
    render(<NotificationContainer />);
    act(() => {
      notification.show({ message: 'One', duration: 3000 });
      notification.show({ message: 'Two', duration: 3000 });
    });
    const [first, second] = closeButtons();
    act(() => {
      first.focus();
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    act(() => {
      fireEvent.click(first);
    });
    expect(document.activeElement).toBe(second);
    // Two's own countdown, started when it appeared, finds focus in it.
    for (let waited = 0; waited < 10000; waited += focusCheckInterval) {
      act(() => {
        vi.advanceTimersByTime(focusCheckInterval);
      });
    }
    expect(screen.getByText('Two')).toBeInTheDocument();
  });

  it('hands focus back to where it came from when every notification closes at once', () => {
    render(
      <>
        <button>Save</button>
        <NotificationContainer />
      </>
    );
    act(() => {
      notification.show({ message: 'One', indefinite: true });
      notification.show({ message: 'Two', indefinite: true });
      notification.show({ message: 'Three', indefinite: true });
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      closeButtons()[1].focus();
    });
    act(() => {
      notification.closeAll();
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Save' })
    );
  });

  it('passes over a notification beside it that has no close button', () => {
    render(<NotificationContainer />);
    act(() => {
      notification.show({ message: 'One', indefinite: true });
      notification.show({ message: 'Two', indefinite: true, hasDelete: false });
      notification.show({ message: 'Three', indefinite: true });
    });
    const [first, third] = closeButtons();
    act(() => {
      first.focus();
    });
    act(() => {
      fireEvent.click(first);
    });
    expect(document.activeElement).toBe(third);
  });

  it('stays in its own stack', () => {
    render(
      <>
        <button>Save</button>
        <NotificationContainer />
      </>
    );
    act(() => {
      notification.show({ message: 'Here', indefinite: true });
      notification.show({
        message: 'Elsewhere',
        indefinite: true,
        position: 'bottom-left',
      });
    });
    const here = within(
      screen.getByText('Here').closest('.notification') as HTMLElement
    ).getByRole('button');
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      here.focus();
    });
    act(() => {
      fireEvent.click(here);
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Save' })
    );
  });

  it('leaves focus alone when a notification leaves without closing', () => {
    const { rerender } = render(
      <>
        <button>Save</button>
        <NotificationContainer position="top-right" />
      </>
    );
    act(() => {
      notification.show({
        message: <a href="#moving">Moving</a>,
        indefinite: true,
        hasDelete: false,
        position: 'top-left',
      });
    });
    act(() => {
      screen.getByRole('button', { name: 'Save' }).focus();
    });
    act(() => {
      screen.getByRole('link', { name: 'Moving' }).focus();
    });
    // A notification shown at the container's new position remounts.
    rerender(
      <>
        <button>Save</button>
        <NotificationContainer position="top-left" />
      </>
    );
    expect(screen.getByText('Moving')).toBeInTheDocument();
    expect(document.activeElement).not.toBe(
      screen.getByRole('button', { name: 'Save' })
    );
  });

  it('finds the next close button under a class prefix', () => {
    render(
      <ConfigProvider classPrefix="bestax-">
        <NotificationContainer />
      </ConfigProvider>
    );
    act(() => {
      notification.show({ message: 'One', indefinite: true });
      notification.show({ message: 'Two', indefinite: true });
    });
    const [first, second] = closeButtons();
    act(() => {
      first.focus();
    });
    act(() => {
      fireEvent.click(first);
    });
    expect(document.activeElement).toBe(second);
  });
});

describe('NotificationContainer mounted after notifications are raised', () => {
  afterEach(() => {
    vi.clearAllTimers();
    // The container is still mounted here, so closing re-renders it.
    act(() => {
      notification.closeAll();
    });
  });

  const shownMessages = () =>
    Array.from(document.body.querySelectorAll('.notification')).map(
      el => el.textContent
    );

  it('shows them when it mounts, in the order they were raised', () => {
    notification.show({ message: 'First', duration: 0 });
    notification.success('Second', { duration: 0 });

    render(<NotificationContainer />);

    expect(shownMessages()).toEqual(['First', 'Second']);
  });

  it('adds later notifications after them without showing any twice', () => {
    notification.show({ message: 'Early', duration: 0 });
    render(<NotificationContainer />);
    expect(shownMessages()).toEqual(['Early']);

    act(() => {
      notification.show({ message: 'Later', duration: 0 });
    });

    expect(shownMessages()).toEqual(['Early', 'Later']);
  });

  it('shows each once under StrictMode', () => {
    notification.show({ message: 'Strict', duration: 0 });
    render(
      <StrictMode>
        <NotificationContainer />
      </StrictMode>
    );
    expect(shownMessages()).toEqual(['Strict']);

    act(() => {
      notification.show({ message: 'Strict later', duration: 0 });
    });

    expect(shownMessages()).toEqual(['Strict', 'Strict later']);
  });

  it('announces them once the region it mounts is in the page', () => {
    notification.show({ message: 'Early', duration: 0 });
    notification.warning('Early warning', { duration: 0 });

    render(<NotificationContainer />);
    const status = screen.getByRole('status');
    // The region mounts empty, alongside the notifications. The warning
    // arrives as an alert, holding its own text.
    expect(status).toBeEmptyDOMElement();
    expect(screen.getByRole('alert')).toHaveTextContent(/^Early warning$/);

    act(() => {
      vi.advanceTimersByTime(announceDelay);
    });

    expect(status).toHaveTextContent(/^Early$/);
  });

  it('keeps one status region and announces once under StrictMode', () => {
    notification.show({ message: 'Strict', duration: 0 });
    render(
      <StrictMode>
        <NotificationContainer />
      </StrictMode>
    );
    act(() => {
      vi.advanceTimersByTime(announceDelay);
    });

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(
      Array.from(screen.getByRole('status').children).map(el => el.textContent)
    ).toEqual(['Strict']);
  });

  it('stops announcing once it unmounts', () => {
    notification.show({ message: 'Unmounted', duration: 0 });
    const { unmount } = render(<NotificationContainer />);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('times each from when it appears, and drops it from the store after', () => {
    notification.show({ message: 'Timed', duration: 3000 });
    // Time spent waiting for a container does not count against it.
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    render(<NotificationContainer />);
    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(screen.getByText('Timed')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Timed')).not.toBeInTheDocument();

    // It left the store as well, so the next notification does not bring it
    // back.
    act(() => {
      notification.show({ message: 'Next', duration: 0 });
    });
    expect(shownMessages()).toEqual(['Next']);
  });

  it('closes one from its delete button', () => {
    notification.show({ message: 'Close me', duration: 0 });
    notification.show({ message: 'Keep me', duration: 0 });
    render(<NotificationContainer />);
    expect(shownMessages()).toEqual(['Close me', 'Keep me']);

    const closeMe = screen
      .getByText('Close me')
      .closest<HTMLElement>('.notification')!;
    fireEvent.click(within(closeMe).getByRole('button'));

    expect(shownMessages()).toEqual(['Keep me']);
  });

  it('shows the queued notification on screen, then the next once it closes', () => {
    const id = notification.show({ message: 'Q1', duration: 0, queue: true });
    notification.show({ message: 'Q2', duration: 0, queue: true });
    render(<NotificationContainer />);
    expect(shownMessages()).toEqual(['Q1']);

    act(() => {
      notification.close(id);
    });
    expect(shownMessages()).toEqual(['Q2']);
  });

  it('renders nothing on the server, then shows them once hydrated', async () => {
    notification.show({ message: 'Before hydration', duration: 0 });
    const app = (
      <main>
        <NotificationContainer />
      </main>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(app);
    document.body.appendChild(container);

    // The server's markup has no notifications in it, whatever has been
    // raised, so the hydrating render has to produce none either.
    expect(container.innerHTML).toBe('<main></main>');

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let unmountRoot = () => {};
    try {
      await act(async () => {
        const root = hydrateRoot(container, app);
        unmountRoot = () => root.unmount();
      });

      expect(errorSpy).not.toHaveBeenCalled();
      expect(shownMessages()).toEqual(['Before hydration']);

      // The status region arrives with it, and announces it once it's in.
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      act(() => {
        vi.advanceTimersByTime(announceDelay);
      });
      expect(screen.getByRole('status')).toHaveTextContent(
        /^Before hydration$/
      );
    } finally {
      // A root left mounted would add its notifications to every later test's.
      await act(async () => unmountRoot());
      errorSpy.mockRestore();
      document.body.removeChild(container);
    }
  });

  it('adds only its status region, in one render, when it hydrates with nothing to show', async () => {
    // Empty the way a closed notification leaves it, not only the way it
    // starts.
    const id = notification.show({ message: 'Gone', duration: 0 });
    notification.close(id);

    const onRender = vi.fn();
    const app = (
      <main>
        <Profiler id="notifications" onRender={onRender}>
          <NotificationContainer />
        </Profiler>
      </main>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(app);
    document.body.appendChild(container);

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let unmountRoot = () => {};
    try {
      await act(async () => {
        const root = hydrateRoot(container, app);
        unmountRoot = () => root.unmount();
      });

      // The hydrating render matches the server's empty markup, and the one
      // render after it portals the region in.
      expect(errorSpy).not.toHaveBeenCalled();
      expect(onRender.mock.calls.map(([, phase]) => phase)).toEqual([
        'mount',
        'update',
      ]);
      expect(container.innerHTML).toBe('<main></main>');
      expect(
        Array.from(document.body.children).filter(el => el !== container)
      ).toEqual([screen.getByRole('status')]);
    } finally {
      await act(async () => unmountRoot());
      errorSpy.mockRestore();
      document.body.removeChild(container);
    }
  });
});

describe('NotificationContainer with notifications shown at their own position', () => {
  afterEach(() => {
    vi.clearAllTimers();
    act(() => {
      notification.closeAll();
    });
  });

  // Where a stack sits, read back from the inline style that fixes it there.
  const positionOf = (stack: HTMLElement) => {
    const edge = stack.style.bottom === '0px' ? 'bottom' : 'top';
    if (stack.style.transform === 'translateX(-50%)') return edge;
    return `${edge}-${stack.style.right ? 'right' : 'left'}`;
  };

  // Each stack the container renders, in page order, with its messages.
  const stacks = () =>
    Array.from(document.body.children)
      .filter(el => el.querySelector(':scope > .notification'))
      .map(stack => [
        positionOf(stack as HTMLElement),
        Array.from(stack.children).map(el => el.textContent),
      ]);

  it('puts a notification shown with a position at that position', () => {
    render(<NotificationContainer position="top-right" />);
    act(() => {
      notification.show({ message: 'Placed', position: 'bottom', duration: 0 });
    });

    expect(stacks()).toEqual([['bottom', ['Placed']]]);
  });

  it("puts a notification shown without one at the container's position", () => {
    render(<NotificationContainer position="bottom-left" />);
    act(() => {
      notification.show({ message: 'Placed', position: 'top', duration: 0 });
      notification.info('Unplaced', { duration: 0 });
    });

    expect(stacks()).toEqual([
      ['top', ['Placed']],
      ['bottom-left', ['Unplaced']],
    ]);
  });

  it('renders a stack for each position in use, in screen order', () => {
    render(<NotificationContainer position="top-right" />);
    act(() => {
      notification.show({
        message: 'BR',
        position: 'bottom-right',
        duration: 0,
      });
      notification.show({ message: 'Default', duration: 0 });
      notification.show({ message: 'TL', position: 'top-left', duration: 0 });
      notification.show({
        message: 'BR 2',
        position: 'bottom-right',
        duration: 0,
      });
    });

    // Across the top, then across the bottom, whatever order they were used
    // in, and no stack for a position nothing is shown at. Each stack keeps
    // its notifications in the order they were shown.
    expect(stacks()).toEqual([
      ['top-left', ['TL']],
      ['top-right', ['Default']],
      ['bottom-right', ['BR', 'BR 2']],
    ]);
  });

  it('adds the room a scroll lock gives back on its side, so a stack stays put', () => {
    // While an overlay locks the page, the window's edges take back the room
    // the page's scrollbar had, and the lock sets it on <html>. Without a
    // lock each variable falls back to 0.
    render(<NotificationContainer position="top-right" />);
    act(() => {
      notification.show({ message: 'Right', duration: 0 });
      notification.show({ message: 'Left', position: 'top-left', duration: 0 });
      notification.show({ message: 'Middle', position: 'bottom', duration: 0 });
    });
    const styleOf = (message: string) =>
      screen.getByText(message).closest('.notification')!.parentElement!.style;
    const left = 'var(--bulma-scroll-lock-offset-left, 0px)';
    const right = 'var(--bulma-scroll-lock-offset-right, 0px)';

    expect(styleOf('Right').right).toBe(right);
    expect(styleOf('Right').left).toBe('');
    expect(styleOf('Left').left).toBe(left);
    expect(styleOf('Left').right).toBe('');
    // A centered stack moves by half of what the two sides take back.
    expect(styleOf('Middle').left).toBe(`calc(50% + (${left} - ${right}) / 2)`);
    expect(styleOf('Middle').right).toBe('');
    // No wider than the window was before the lock.
    for (const message of ['Right', 'Left', 'Middle']) {
      expect(styleOf(message).maxWidth).toBe(`calc(100% - ${left} - ${right})`);
    }
  });

  it("gives a notification at the container's own position the container's stack", () => {
    // What a container rendered before notifications could be placed on
    // their own: one stack, fixed to the container's position, and then the
    // status region, which says nothing until the announcements are due.
    const { container } = render(<NotificationContainer position="bottom" />);
    act(() => {
      notification.show({ message: 'One', duration: 0 });
      notification.show({ message: 'Two', position: 'bottom', duration: 0 });
    });

    expect(
      Array.from(document.body.children)
        .filter(el => el !== container)
        .map(el => el.outerHTML)
    ).toEqual([
      '<div style="position: fixed; z-index: 100; display: flex; flex-direction: column-reverse; gap: 0.75rem; padding: 1rem; pointer-events: none; max-width: calc(100% - var(--bulma-scroll-lock-offset-left, 0px) - var(--bulma-scroll-lock-offset-right, 0px)); bottom: 0px; left: calc(50% + (var(--bulma-scroll-lock-offset-left, 0px) - var(--bulma-scroll-lock-offset-right, 0px)) / 2); transform: translateX(-50%); align-items: center;">' +
        '<div class="notification has-delete" style="pointer-events: auto;"><button type="button" class="delete" aria-label="Close notification"><span class="delete-target" aria-hidden="true"></span></button><span>One</span></div>' +
        '<div class="notification has-delete" style="pointer-events: auto;"><button type="button" class="delete" aria-label="Close notification"><span class="delete-target" aria-hidden="true"></span></button><span>Two</span></div>' +
        '</div>',
      '<div role="status" aria-live="polite" aria-atomic="false" style="position: absolute; width: 1px; height: 1px; padding: 0px; margin: -1px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); clip-path: inset(50%); white-space: nowrap; border: 0px;"></div>',
    ]);
  });

  it('removes a stack once its last notification is closed, leaving the others', () => {
    render(<NotificationContainer position="top-right" />);
    act(() => {
      notification.show({ message: 'Stay', duration: 0 });
      notification.show({ message: 'Go', position: 'top-left', duration: 0 });
    });
    expect(stacks()).toHaveLength(2);

    const go = screen.getByText('Go').closest<HTMLElement>('.notification')!;
    fireEvent.click(within(go).getByRole('button'));

    expect(stacks()).toEqual([['top-right', ['Stay']]]);
  });

  it('times a notification out at its own position', () => {
    render(<NotificationContainer position="top-right" />);
    act(() => {
      notification.show({ message: 'Stay', duration: 0 });
      notification.show({
        message: 'Timed',
        position: 'bottom-left',
        duration: 1000,
      });
    });

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(stacks()).toEqual([
      ['top-right', ['Stay']],
      ['bottom-left', ['Timed']],
    ]);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(stacks()).toEqual([['top-right', ['Stay']]]);
  });

  it('keeps one queue across positions, each shown at its own', () => {
    render(<NotificationContainer position="top-right" />);
    let first = '';
    act(() => {
      first = notification.show({
        message: 'Q1',
        position: 'bottom-right',
        queue: true,
        duration: 0,
      });
      notification.show({ message: 'Q2', queue: true, duration: 0 });
    });

    // The second waits for the first, although it would go somewhere else.
    expect(stacks()).toEqual([['bottom-right', ['Q1']]]);

    act(() => {
      notification.close(first);
    });
    expect(stacks()).toEqual([['top-right', ['Q2']]]);
  });

  it("moves the notifications at the container's position when it changes, without remounting them", () => {
    const { rerender } = render(<NotificationContainer position="top-right" />);
    act(() => {
      notification.show({ message: 'Follows', duration: 0 });
      notification.show({
        message: 'Stays',
        position: 'bottom-left',
        duration: 0,
      });
    });
    const follows = screen.getByText('Follows').closest('.notification');

    rerender(<NotificationContainer position="top-left" />);

    expect(stacks()).toEqual([
      ['top-left', ['Follows']],
      ['bottom-left', ['Stays']],
    ]);
    expect(screen.getByText('Follows').closest('.notification')).toBe(follows);
  });

  it('places notifications shown before it mounts', () => {
    notification.show({ message: 'Early', position: 'bottom', duration: 0 });
    notification.show({ message: 'Early default', duration: 0 });

    render(<NotificationContainer position="top-left" />);

    expect(stacks()).toEqual([
      ['top-left', ['Early default']],
      ['bottom', ['Early']],
    ]);
  });

  it('shows each once under StrictMode', () => {
    notification.show({
      message: 'Early',
      position: 'bottom-left',
      duration: 0,
    });
    render(
      <StrictMode>
        <NotificationContainer />
      </StrictMode>
    );
    act(() => {
      notification.show({ message: 'Later', duration: 0 });
    });

    expect(stacks()).toEqual([
      ['top-right', ['Later']],
      ['bottom-left', ['Early']],
    ]);
  });

  it('renders nothing on the server, then places them once hydrated', async () => {
    notification.show({
      message: 'Placed',
      position: 'bottom-right',
      duration: 0,
    });
    notification.show({ message: 'Default', duration: 0 });
    const app = (
      <main>
        <NotificationContainer />
      </main>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(app);
    document.body.appendChild(container);
    expect(container.innerHTML).toBe('<main></main>');

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let unmountRoot = () => {};
    try {
      await act(async () => {
        const root = hydrateRoot(container, app);
        unmountRoot = () => root.unmount();
      });

      expect(errorSpy).not.toHaveBeenCalled();
      expect(stacks()).toEqual([
        ['top-right', ['Default']],
        ['bottom-right', ['Placed']],
      ]);
    } finally {
      await act(async () => unmountRoot());
      errorSpy.mockRestore();
      document.body.removeChild(container);
    }
  });
});

describe('Notification deprecated color values', () => {
  let warnSpy: MockInstance;

  beforeEach(() => {
    resetColorDeprecationWarnings();
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    notification.closeAll();
    warnSpy.mockRestore();
  });

  test('still emits is-grey but warns once in development', () => {
    const { rerender } = render(<Notification color="grey">Grey</Notification>);
    expect(screen.getByText('Grey').closest('div')).toHaveClass('is-grey');
    rerender(<Notification color="grey">Grey</Notification>);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('<Notification color="grey">')
    );
  });

  test('does not warn for a CSS-backed color', () => {
    render(<Notification color="primary">Primary</Notification>);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  test('warns for a dead color through the programmatic API', () => {
    render(<NotificationContainer />);
    act(() => {
      notification.show({
        message: 'Programmatic',
        color: 'grey-light',
        duration: 0,
      });
    });
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('<Notification color="grey-light">')
    );
  });
});
