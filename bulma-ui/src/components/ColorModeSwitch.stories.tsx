import type { Meta, StoryObj } from '@storybook/react-vite';
import { ColorModeSwitch } from './ColorModeSwitch';
import { Block } from '../elements/Block';
import { Icon } from '../elements/Icon';
import { Footer } from '../layout/Footer';

const meta: Meta<typeof ColorModeSwitch> = {
  title: 'Components/ColorModeSwitch',
  component: ColorModeSwitch,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Light, dark and system as three segments, for a footer or a settings page. It remembers the choice, and System follows the OS. It writes the scheme on <html> itself, so it needs no Theme, and it stays in step with every other control, tab and the OS. It renders through SegmentedControl, so it is a named radio group with the same keys, colors and sizes. Picking a choice here changes the scheme of this whole Storybook page.',
      },
    },
  },
  argTypes: {
    storageKey: {
      control: false,
      description:
        'The localStorage key the choice is saved under (default "theme"); give every control, the hook and the head script the same one',
    },
    showLabel: {
      control: 'boolean',
      description:
        'Shows each word beside its glyph (default); off, each is a glyph named by its word',
    },
    labels: {
      control: 'object',
      description: 'Translations for the three choices and the group’s name',
    },
    icons: {
      control: false,
      description: 'Glyphs of your own: an Icon name or a node',
    },
    color: {
      control: 'select',
      options: ['primary', 'link', 'info', 'success', 'warning', 'danger'],
      description: 'The picked segment’s fill, as on SegmentedControl',
    },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
      description: 'Size of the segments',
    },
    hasAddons: {
      control: 'boolean',
      description: 'Joins the segments into one row (default)',
    },
  },
  args: { storageKey: 'bestax-storybook-mode' },
};

export default meta;
type Story = StoryObj<typeof ColorModeSwitch>;

/** Pick one with a click or the arrow keys. */
export const Default: Story = {};

/** Glyphs alone, each still named by its word. */
export const IconOnly: Story = {
  args: { showLabel: false },
};

/** Small and centered in a footer. */
export const InAFooter: Story = {
  render: args => (
    <Footer>
      <ColorModeSwitch {...args} size="small" isCentered />
    </Footer>
  ),
};

/** Another language, the group's name included. */
export const Translated: Story = {
  args: {
    labels: {
      group: 'Thème',
      light: 'Clair',
      dark: 'Sombre',
      system: 'Système',
    },
  },
};

/** Icons of your own: a name from the icon library, or any node. */
export const CustomIcons: Story = {
  args: {
    icons: {
      light: 'sun',
      dark: 'moon',
      system: <Icon name="circle-half-stroke" />,
    },
  },
};

/** The sizes and fills SegmentedControl has. */
export const ColorsAndSizes: Story = {
  render: args => (
    <>
      <Block>
        <ColorModeSwitch {...args} size="small" color="primary" />
      </Block>
      <Block>
        <ColorModeSwitch {...args} color="info" />
      </Block>
      <Block>
        <ColorModeSwitch {...args} size="medium" hasAddons={false} />
      </Block>
    </>
  ),
};
