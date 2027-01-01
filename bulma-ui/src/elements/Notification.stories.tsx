import React from 'react';
import { Meta, StoryObj } from '@storybook/react-vite';
import {
  Notification,
  NotificationProps,
  NotificationContainer,
  notification,
} from './Notification';
import { Button } from './Button';
import { Columns } from '../columns/Columns';
import { Column } from '../columns/Column';
import { Buttons } from './Buttons';

// Separate component for dismissible notification to comply with react-hooks/rules-of-hooks
const DismissibleNotification: React.FC<NotificationProps> = props => {
  const [isVisible, setIsVisible] = React.useState(true);
  if (!isVisible) return <p>Notification dismissed!</p>;
  return (
    <Notification {...props} hasDelete onDelete={() => setIsVisible(false)} />
  );
};

const meta: Meta<typeof Notification> = {
  title: 'Elements/Notification',
  component: Notification,
  tags: ['autodocs'],
  argTypes: {
    color: {
      control: 'select',
      options: [
        'primary',
        'link',
        'info',
        'success',
        'warning',
        'danger',
        'black',
        'white',
        'light',
        'dark',
      ],
      description:
        'Bulma color modifier (`is-<color>`); only CSS-backed values are listed.',
    },
    isLight: {
      control: 'boolean',
      description: 'Use the light color variant.',
    },
    isSoft: {
      control: 'boolean',
      description:
        'Use a light variant that turns to a dark tint on a dark page.',
    },
    hasDelete: {
      control: 'boolean',
      description: 'Shows a close (delete) button in the notification.',
    },
    ariaCloseLabel: {
      control: 'text',
      description:
        'Names the close button, in place of "Close notification", for an app in another language.',
    },
    m: {
      control: 'select',
      options: ['0', '1', '2', '3', '4', '5', '6', 'auto'],
      description: 'Bulma margin helper.',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes.',
    },
  },
};

export default meta;

type Story = StoryObj<typeof Notification>;

export const Default: Story = {
  args: {
    children: 'This is a default notification.',
  },
};

export const Primary: Story = {
  args: {
    color: 'primary',
    children: 'This is a primary notification.',
  },
};

export const PrimaryLight: Story = {
  args: {
    color: 'primary',
    isLight: true,
    children: 'This is a light primary notification.',
  },
};

export const Success: Story = {
  args: {
    color: 'success',
    children: 'This is a success notification.',
  },
};

export const SuccessLight: Story = {
  args: {
    color: 'success',
    isLight: true,
    children: 'This is a light success notification.',
  },
};

export const Warning: Story = {
  args: {
    color: 'warning',
    children: 'This is a warning notification.',
  },
};

export const WarningLight: Story = {
  args: {
    color: 'warning',
    isLight: true,
    children: 'This is a light warning notification.',
  },
};

export const Danger: Story = {
  args: {
    color: 'danger',
    children: 'This is a danger notification.',
  },
};

export const DangerLight: Story = {
  args: {
    color: 'danger',
    isLight: true,
    children: 'This is a light danger notification.',
  },
};

export const Info: Story = {
  args: {
    color: 'info',
    children: 'This is an info notification.',
  },
};

export const InfoLight: Story = {
  args: {
    color: 'info',
    isLight: true,
    children: 'This is a light info notification.',
  },
};

export const Link: Story = {
  args: {
    color: 'link',
    children: 'This is a link notification.',
  },
};

export const LinkLight: Story = {
  args: {
    color: 'link',
    isLight: true,
    children: 'This is a light link notification.',
  },
};

export const Soft: Story = {
  render: () => (
    <>
      <Notification isSoft hasDelete>
        No color: see <a href="#soft">the order</a>, <strong>ready</strong> now.
      </Notification>
      {(
        [
          'primary',
          'link',
          'info',
          'success',
          'warning',
          'danger',
          'white',
          'black',
          'light',
          'dark',
        ] as const
      ).map(color => (
        <Notification key={color} color={color} isSoft hasDelete>
          {color}: see <a href="#soft">the order</a>, <strong>ready</strong>{' '}
          now.
        </Notification>
      ))}
    </>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The isSoft prop looks as isLight does on a light page, and turns to a dark tint of the same color on a dark one.',
      },
    },
  },
};

export const WithDelete: Story = {
  render: (args: NotificationProps) => <DismissibleNotification {...args} />,
  args: {
    color: 'info',
    children: 'Click the delete button to dismiss this notification.',
  },
};

/**
 * On a narrow column the text wraps before the close button rather than
 * running under it.
 */
export const WithDeleteInANarrowColumn: Story = {
  render: (args: NotificationProps) => (
    <Columns>
      <Column size="one-third">
        <DismissibleNotification {...args} />
      </Column>
    </Columns>
  ),
  args: {
    color: 'info',
    children:
      'Your changes were saved, and everyone on the project can see them now.',
  },
};

export const WithMargin: Story = {
  args: {
    children: 'This notification has a margin.',
    m: '4',
  },
};

export const CustomContent: Story = {
  args: {
    color: 'warning',
    children: (
      <>
        <strong>Warning!</strong> This notification contains{' '}
        <a href="#">custom content</a>.
      </>
    ),
  },
};

/**
 * Programmatic notification API.
 */
export const ProgrammaticAPI: Story = {
  render: function ProgrammaticExample() {
    return (
      <div style={{ padding: '2rem' }}>
        <NotificationContainer position="top-right" />
        <Buttons>
          <Button
            color="success"
            onClick={() => notification.success('Changes saved!')}
          >
            Success
          </Button>
          <Button
            color="danger"
            onClick={() => notification.danger('Something went wrong!')}
          >
            Danger
          </Button>
          <Button
            color="warning"
            onClick={() => notification.warning('Check your input')}
          >
            Warning
          </Button>
          <Button
            color="info"
            onClick={() => notification.info('New update available')}
          >
            Info
          </Button>
          <Button
            onClick={() =>
              notification.show({
                message: 'Custom notification',
                color: 'primary',
                isLight: true,
                duration: 5000,
              })
            }
          >
            Custom
          </Button>
          <Button
            onClick={() =>
              notification.show({
                message: 'Shown at bottom-left',
                position: 'bottom-left',
                duration: 3000,
              })
            }
          >
            Bottom Left
          </Button>
          <Button color="danger" onClick={() => notification.closeAll()}>
            Close All
          </Button>
        </Buttons>
      </div>
    );
  },
};

/**
 * Queued notifications display one at a time.
 */
export const QueuedNotifications: Story = {
  render: function QueuedExample() {
    return (
      <div style={{ padding: '2rem' }}>
        <NotificationContainer position="top-right" />
        <p className="mb-4">Queued notifications display one at a time.</p>
        <Buttons>
          <Button
            color="primary"
            onClick={() => {
              notification.show({
                message: 'Queued 1 of 3',
                color: 'info',
                queue: true,
                duration: 2000,
              });
              notification.show({
                message: 'Queued 2 of 3',
                color: 'success',
                queue: true,
                duration: 2000,
              });
              notification.show({
                message: 'Queued 3 of 3',
                color: 'warning',
                queue: true,
                duration: 2000,
              });
            }}
          >
            Show 3 Queued
          </Button>
          <Button
            onClick={() =>
              notification.show({
                message: 'Non-queued (stacks)',
                duration: 3000,
              })
            }
          >
            Non-Queued
          </Button>
        </Buttons>
      </div>
    );
  },
};

/**
 * Different positions for programmatic notifications.
 */
export const Positions: Story = {
  render: function PositionsExample() {
    const [pos, setPos] = React.useState<
      | 'top-left'
      | 'top'
      | 'top-right'
      | 'bottom-left'
      | 'bottom'
      | 'bottom-right'
    >('top-right');

    return (
      <div style={{ padding: '2rem' }}>
        <NotificationContainer position={pos} />
        <Buttons>
          {(
            [
              'top-left',
              'top',
              'top-right',
              'bottom-left',
              'bottom',
              'bottom-right',
            ] as const
          ).map(p => (
            <Button
              key={p}
              color={pos === p ? 'primary' : undefined}
              onClick={() => {
                setPos(p);
                notification.closeAll();
                notification.info(`Position: ${p}`, { duration: 3000 });
              }}
            >
              {p}
            </Button>
          ))}
        </Buttons>
      </div>
    );
  },
};
