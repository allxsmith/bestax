import React, { useState } from 'react';
import { Meta, StoryObj } from '@storybook/react-vite';
import { within, userEvent } from 'storybook/test';
import { Tag, TagProps } from './Tag';
import { Tags } from './Tags';
import { Delete } from './Delete';
import { Box } from './Box';

// Wrapper component for a dismissible tag: a tag, and the delete tag that
// removes it, named after it. The story's args style both.
const DismissibleTagWrapper: React.FC<TagProps> = props => {
  const [isVisible, setIsVisible] = useState(true);
  return isVisible ? (
    <Tags hasAddons>
      <Tag {...props} isDelete={false}>
        React
      </Tag>
      <Tag
        {...props}
        aria-label="Remove React"
        onDelete={() => setIsVisible(false)}
      />
    </Tags>
  ) : (
    <></>
  );
};

// Wrapper component for combined tag with Delete
const CombinedTagWithDeleteWrapper: React.FC<TagProps> = props => {
  const [isVisible, setIsVisible] = useState(true);
  return isVisible ? (
    <Tags hasAddons>
      <Tag {...props}>
        Tag with Delete
        <Delete
          ariaLabel="Remove Tag with Delete"
          onClick={() => setIsVisible(false)}
        />
      </Tag>
    </Tags>
  ) : (
    <></>
  );
};

const meta: Meta<typeof Tag> = {
  title: 'Elements/Tag',
  component: Tag,
  tags: ['autodocs'],
  argTypes: {
    as: {
      control: 'select',
      options: ['span', 'a', 'button'],
      description:
        'Element to render. A tag that does something takes `button` or `a`, so a keyboard reaches it.',
    },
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
        'dark',
        'light',
        'white',
      ],
    },
    size: {
      control: 'select',
      options: ['normal', 'medium', 'large'],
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
    isRounded: { control: 'boolean' },
    isDelete: { control: 'boolean' },
    isHoverable: { control: 'boolean' },
    m: {
      control: 'select',
      options: ['0', '1', '2', '3', '4', '5', '6', 'auto'],
    },
    className: { control: 'text' },
  },
  decorators: [
    Story => (
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Tag>;

export const Default: Story = {
  args: {
    children: 'Default Tag',
  },
};

export const Primary: Story = {
  args: {
    children: 'Primary Tag',
    color: 'primary',
  },
};

export const Light: Story = {
  args: {
    children: 'Light Primary Tag',
    color: 'primary',
    isLight: true,
  },
  parameters: {
    docs: {
      description: {
        story:
          'The isLight prop renders the light variant of the chosen color.',
      },
    },
  },
};

const softColors = [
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
] as const;

export const Soft: Story = {
  render: () => (
    <Tags>
      <Tag isSoft>No color</Tag>
      {softColors.map(color => (
        <Tag key={color} color={color} isSoft>
          {color}
        </Tag>
      ))}
    </Tags>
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

export const SoftOnADarkSurface: Story = {
  render: () => (
    <Box data-theme="dark">
      <Tags>
        <Tag color="success" isSoft>
          isSoft
        </Tag>
        <Tag color="success" isLight>
          isLight
        </Tag>
      </Tags>
    </Box>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'In an element set to the dark scheme, a soft tag turns dark whatever the page around it is, and a light one stays pale.',
      },
    },
  },
};

export const Medium: Story = {
  args: {
    children: 'Medium Tag',
    size: 'medium',
  },
};

export const Large: Story = {
  args: {
    children: 'Large Tag',
    size: 'large',
  },
};

export const Rounded: Story = {
  args: {
    children: 'Rounded Tag',
    isRounded: true,
  },
};

export const DeleteTag: Story = {
  render: args => <DismissibleTagWrapper {...args} isDelete />,
};

export const WithMargin: Story = {
  args: {
    children: 'Tag with Margin',
    m: '4',
  },
};

export const Combined: Story = {
  args: {
    children: 'Combined Tag',
    color: 'success',
    size: 'medium',
    isRounded: true,
    m: '2',
  },
};

export const Colors: Story = {
  render: () => (
    <>
      {[
        'primary',
        'link',
        'info',
        'success',
        'warning',
        'danger',
        'black',
        'dark',
        'light',
        'white',
      ].map(color => (
        <Tag key={color} color={color as TagProps['color']} isHoverable>
          {color.charAt(0).toUpperCase() + color.slice(1)}
        </Tag>
      ))}
    </>
  ),
};

export const SizesTogether: Story = {
  render: () => (
    <>
      {['primary', 'success', 'danger'].map(color => (
        <div key={color} style={{ display: 'flex', gap: '10px' }}>
          <Tag color={color as TagProps['color']} size="normal" isHoverable>
            {color.charAt(0).toUpperCase() + color.slice(1)} Normal
          </Tag>
          <Tag color={color as TagProps['color']} size="medium" isHoverable>
            {color.charAt(0).toUpperCase() + color.slice(1)} Medium
          </Tag>
          <Tag color={color as TagProps['color']} size="large" isHoverable>
            {color.charAt(0).toUpperCase() + color.slice(1)} Large
          </Tag>
        </div>
      ))}
    </>
  ),
};

export const HoverState: Story = {
  args: {
    children: 'Hoverable Tag',
    color: 'primary',
    isHoverable: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tag = canvas.getByText('Hoverable Tag');
    await userEvent.hover(tag);
  },
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates Bulma\'s hover shade with the is-hoverable class. It\'s only a look: a tag that does something takes `as="button"` or `as="a"`.',
      },
    },
  },
};

export const TagWithDelete: Story = {
  render: args => (
    <CombinedTagWithDeleteWrapper {...args} color="primary" size="medium" />
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Shows a tag with a Delete component, dismissible when the delete button is clicked.',
      },
    },
  },
};

export const LinkOrButton: Story = {
  render: () => (
    <Tags>
      <Tag as="a" href="#components" color="info">
        Components
      </Tag>
      <Tag as="button" color="primary" onClick={() => {}}>
        Open issues
      </Tag>
    </Tags>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'A tag that does something renders the link or button Bulma styles with `as`, so a keyboard reaches it and a screen reader announces it as one.',
      },
    },
  },
};
