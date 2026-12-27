import type { Meta, StoryObj } from '@storybook/react-vite';
import { useColorMode } from './useColorMode';
import { Button } from '../elements/Button';
import { Buttons } from '../elements/Buttons';
import { Paragraph } from '../elements/Paragraph';
import { Strong } from '../elements/Strong';

interface ModePickerProps {
  /** The `localStorage` key the choice is saved under. */
  storageKey?: string;
}

/** Controls of your own on the hook: a line of text and three buttons. */
const ModePicker = ({ storageKey }: ModePickerProps) => {
  const { colorMode, scheme, setColorMode } = useColorMode({ storageKey });
  return (
    <>
      <Paragraph mb="3">
        You picked <Strong>{colorMode}</Strong>, so the page is{' '}
        <Strong>{scheme}</Strong>.
      </Paragraph>
      <Buttons>
        <Button onClick={() => setColorMode('light')}>Light</Button>
        <Button onClick={() => setColorMode('dark')}>Dark</Button>
        <Button onClick={() => setColorMode('system')}>System</Button>
      </Buttons>
    </>
  );
};

const meta: Meta<typeof ModePicker> = {
  title: 'Helpers/useColorMode',
  component: ModePicker,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The visitor’s light, dark or system choice, kept between visits, for a control of your own. It gives the choice, the scheme on screen and the function that changes it, and writes the scheme on <html> itself, so it needs no Theme. ColorModeToggle and ColorModeSwitch are built on it. Picking a mode here changes the scheme of this whole Storybook page.',
      },
    },
  },
  argTypes: {
    storageKey: {
      control: false,
      description:
        'The localStorage key the choice is saved under (default "theme")',
    },
  },
  args: { storageKey: 'bestax-storybook-mode' },
};

export default meta;
type Story = StoryObj<typeof ModePicker>;

/** Pick one, then reload the page: the choice is still there. */
export const Default: Story = {};
