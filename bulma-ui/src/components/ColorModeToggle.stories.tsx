import type { Meta, StoryObj } from '@storybook/react-vite';
import { ColorModeSwitch } from './ColorModeSwitch';
import { ColorModeToggle } from './ColorModeToggle';
import { Navbar } from './Navbar';
import { Buttons } from '../elements/Buttons';
import { Icon } from '../elements/Icon';
import { Level } from '../layout/Level';

const meta: Meta<typeof ColorModeToggle> = {
  title: 'Components/ColorModeToggle',
  component: ColorModeToggle,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'One icon button that switches the page between light and dark, and remembers the choice. A light page shows a moon named "Switch to dark mode", a dark one a sun named "Switch to light mode". It writes the scheme on <html> itself, so it needs no Theme, and it stays in step with every other control, tab and the OS. It renders through IconButton, so it takes the same colors and sizes. Pressing it here changes the scheme of this whole Storybook page.',
      },
    },
  },
  argTypes: {
    storageKey: {
      control: false,
      description:
        'The localStorage key the choice is saved under (default "theme"); give every control, the hook and the head script the same one',
    },
    labels: {
      control: 'object',
      description:
        'Translations: dark names the button on a light page, light on a dark one',
    },
    icons: {
      control: false,
      description:
        'Glyphs of your own, keyed by the scheme a press gives: an Icon name or a node',
    },
    color: {
      control: 'select',
      options: ['primary', 'link', 'white', 'light', 'dark', 'text', 'ghost'],
      description: 'Bulma color, as on Button',
    },
    size: {
      control: 'select',
      options: ['small', 'normal', 'medium', 'large'],
      description: 'Size of the button, as on Button',
    },
    isRounded: {
      control: 'boolean',
      description: 'Makes the button a circle',
    },
    isDisabled: {
      control: 'boolean',
      description: 'Disables the button, so it switches nothing',
    },
    onClick: {
      control: false,
      description:
        'Runs before the switch; calling preventDefault() in it stops the switch',
    },
  },
  args: { storageKey: 'bestax-storybook-mode' },
};

export default meta;
type Story = StoryObj<typeof ColorModeToggle>;

/** Press it: the page flips, and it now offers the way back. */
export const Default: Story = {};

/** In the brand part of a navbar, which phones show too. */
export const InANavbar: Story = {
  render: args => (
    <Navbar aria-label="Site">
      <Navbar.Brand>
        <Navbar.Item href="#home">Tallypost</Navbar.Item>
        <Navbar.Item as="div">
          <ColorModeToggle {...args} />
        </Navbar.Item>
      </Navbar.Brand>
    </Navbar>
  ),
};

/** Another language. The name says what a press does in both states. */
export const Translated: Story = {
  args: {
    labels: {
      light: 'Passer en mode clair',
      dark: 'Passer en mode sombre',
    },
  },
};

/** Icons of your own: a name from the icon library, or any node. */
export const CustomIcons: Story = {
  args: {
    icons: {
      dark: 'moon',
      light: <Icon name="lightbulb" variant="regular" />,
    },
  },
};

/** Every color, size and shape an IconButton takes. */
export const ColorsAndSizes: Story = {
  render: args => (
    <Buttons>
      <ColorModeToggle {...args} size="small" />
      <ColorModeToggle {...args} color="link" />
      <ColorModeToggle {...args} color="dark" isRounded />
      <ColorModeToggle {...args} color="ghost" size="medium" />
    </Buttons>
  ),
};

/** A toggle in the header and a switch in the footer always agree. */
export const WithASwitch: Story = {
  render: args => (
    <Level>
      <Level.Left>
        <ColorModeToggle {...args} />
      </Level.Left>
      <Level.Right>
        <ColorModeSwitch storageKey={args.storageKey} size="small" />
      </Level.Right>
    </Level>
  ),
};
