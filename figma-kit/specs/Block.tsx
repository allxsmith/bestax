import {
  Block,
  Box,
  Title,
  Paragraph,
  Button,
  Notification,
  Progress,
} from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import type { ReactNode } from 'react';
const PX: Record<string, string> = {
  '24px': 'default',
  '0px': '0',
  '12px': '3',
  '16px': '4',
  '48px': '6',
};
/** In the kit the space under a block is part of it. Only a block drawn that way becomes an instance. In a page it is a plain frame with the space as a gap. */
const Spaced = ({ mb, children }: { mb?: string; children: ReactNode }) => (
  <Block
    style={{
      marginBottom: 0,
      paddingBottom:
        mb === undefined ? 'var(--bulma-block-spacing)' : mb + 'px',
    }}
  >
    {children}
  </Block>
);
const MB: Record<string, string | undefined> = {
  default: undefined,
  '0': '0',
  '3': '12',
  '4': '16',
  '5': '24',
  '6': '48',
};
export default kit({
  name: 'Block',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Block',
      code: v => ({ mb: v.mb === 'default' ? undefined : v.mb }),
      of: Block,
      when: p => !!p.style?.paddingBottom,
      description: 'Groups content and keeps the same space under each group.',
      width: 320,
      gap: 32,
      axes: { mb: ['default', '0', '3', '4', '5', '6'] },
      render: v => (
        <Block
          style={{
            marginBottom: 0,
            paddingBottom:
              MB[v.mb] === undefined
                ? 'var(--bulma-block-spacing)'
                : MB[v.mb] + 'px',
          }}
        >
          <div data-kit-slot="" data-kit-name="children">
            <Paragraph>Block content</Paragraph>
          </div>
        </Block>
      ),
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
      toVariant: (p, el) => ({
        mb: PX[getComputedStyle(el).paddingBottom] ?? 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Parts of a form page',
      note: 'Each block keeps 24 pixels under it. The last one has none.',
      render: () => (
        <Box>
          <Spaced>
            <Title as="h3" size="5" mb="1">
              Notifications
            </Title>
            <Paragraph>Choose what we email you about.</Paragraph>
          </Spaced>
          <Spaced>
            <Notification color="info" isLight>
              You get a summary every Monday.
            </Notification>
          </Spaced>
          <Spaced mb="0">
            <Button color="primary">Save</Button>
          </Spaced>
        </Box>
      ),
    },
    {
      title: 'A label and a bar',
      note: 'With `mb` at 3 the two stay close.',
      render: () => (
        <div>
          <Spaced mb="12">
            <Paragraph>Uploading 4 of 8 files</Paragraph>
          </Spaced>
          <Spaced mb="0">
            <Progress
              value={50}
              max={100}
              color="primary"
              aria-label="Upload"
            />
          </Spaced>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A plain wrapper that keeps the same space between the parts of a page.',
    anatomy: [
      ['children', 'The slot for the content.'],
      ['space below', '24 pixels, or the `mb` step.'],
    ],
    usage: [
      'Stack blocks in a frame with no gap. Each one brings its own space.',
      '`mb` is the spacing step: 0 is none, 3 is 12 pixels, 4 is 16, 5 is 24 and 6 is 48.',
      'Set `mb` to 0 on the last block. In code the last one drops its space by itself.',
      'In code the space is a margin, outside the block. Here it is padding, so an instance takes it along.',
      'To space many things evenly, Stack is simpler.',
    ],
    dos: ['Put one group of related content in each block.'],
    donts: ["Don't use it for a surface with a fill or a shadow. Use Box."],
    a11y: ['A block is only layout. Screen readers do not notice it.'],
  },
});
