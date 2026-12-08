import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusRegion } from './statusRegion';
import { Button } from '../elements/Button';
import { Paragraph } from '../elements/Paragraph';

const meta: Meta<typeof StatusRegion> = {
  title: 'Helpers/StatusRegion',
  component: StatusRegion,
  parameters: {
    docs: {
      description: {
        component:
          "A visually hidden, polite `status` live region that announces each item of a list once, as it appears. It's the region the library's own components announce through, and it needs no stylesheet.",
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    items: {
      control: false,
      description:
        'The items to announce, in the order they appeared, each with an `id` no other item in the list has. Each is announced once, when its `id` joins the list, and again if it leaves and comes back.',
    },
    describe: {
      control: false,
      description:
        'The text to announce for an item, or `null` to skip it. It runs after the commit that shows the item, so it can read its rendered text.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof StatusRegion>;

/** One line of what the region said. */
interface Line {
  id: string;
  text: string;
}

const sayText = (line: Line) => line.text;

const SaveDemo = () => {
  const [saves, setSaves] = useState(0);
  const said: Line[] = saves
    ? [{ id: String(saves), text: `Draft saved (${saves})` }]
    : [];
  return (
    <>
      <Button type="button" onClick={() => setSaves(n => n + 1)}>
        Save draft
      </Button>
      <Paragraph mt="3" textColor="grey" aria-hidden="true">
        {saves
          ? `A screen reader heard: Draft saved (${saves})`
          : 'Nothing said yet'}
      </Paragraph>
      <StatusRegion items={said} describe={sayText} />
    </>
  );
};

/**
 * A line now and then: the latest message as a list of one, with a new `id`
 * for each save, so a second save is announced too. The grey line shows what
 * the hidden region says.
 */
export const Default: Story = {
  render: () => <SaveDemo />,
};
