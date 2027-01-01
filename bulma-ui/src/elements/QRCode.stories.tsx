import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { QRCode } from './QRCode';
import { Block } from './Block';
import { Box } from './Box';
import { Code } from './Code';
import { CopyButton } from './CopyButton';
import { Link } from './Link';
import { Paragraph } from './Paragraph';
import { Field } from '../form/Field';
import { Input } from '../form/Input';

const LINK = 'https://bestax.io';

const meta: Meta<typeof QRCode> = {
  title: 'Elements/QRCode',
  component: QRCode,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A link or other text as a QR code for a phone’s camera: an SVG that stays black on white in both color schemes, with the white margin a scanner needs. Put the link or key beside it as text, for anyone who can’t scan it.',
      },
    },
  },
  args: {
    value: LINK,
    label: 'QR code to open bestax.io',
  },
  argTypes: {
    value: {
      control: 'text',
      description: 'The text the code holds, usually a link',
    },
    label: {
      control: 'text',
      description: 'What the code is for; names it for a screen reader',
    },
    size: {
      control: { type: 'range', min: 60, max: 480, step: 4 },
      description:
        'Width and height in pixels, rounded to whole pixels a module',
    },
    errorCorrection: {
      control: 'inline-radio',
      options: ['L', 'M', 'Q', 'H'],
      description: 'How much of the code can be damaged and still scan',
    },
    className: {
      control: 'text',
      description: 'Additional CSS classes to apply',
    },
  },
};

export default meta;
type Story = StoryObj<typeof QRCode>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const code = within(canvasElement).getByRole('img', {
      name: 'QR code to open bestax.io',
    });
    // 25 modules and the margin around them, at five pixels each.
    await expect(code).toHaveAttribute('width', '165');
  },
};

export const Sizes: Story = {
  render: () => (
    <>
      <QRCode value={LINK} label="Small" size={99} mr="4" />
      <QRCode value={LINK} label="The default" mr="4" />
      <QRCode value={LINK} label="Large" size={264} />
    </>
  ),
};

export const ErrorCorrection: Story = {
  render: () => (
    <>
      {(['L', 'M', 'Q', 'H'] as const).map(level => (
        <QRCode
          key={level}
          value="https://bestax.io/docs/api/elements/qrcode"
          label={`Level ${level}`}
          errorCorrection={level}
          mr="4"
        />
      ))}
    </>
  ),
};

export const TwoFactorSetup: Story = {
  render: () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    return (
      <Box>
        <Paragraph mb="3">
          Scan this with your authenticator app, or type in the setup key.
        </Paragraph>
        <QRCode
          value={`otpauth://totp/Example:demo%40example.com?secret=${secret}&issuer=Example`}
          label="QR code to set up your authenticator app"
          size={220}
        />
        <Block
          mt="3"
          display="flex"
          flexWrap="wrap"
          alignItems="center"
          gap="3"
        >
          <Code>{secret}</Code>
          <CopyButton
            value={secret}
            size="small"
            labels={{ copy: 'Copy setup key' }}
          />
        </Block>
      </Box>
    );
  },
};

export const AccentsAndEmoji: Story = {
  args: {
    value: 'Rendez-vous au café à 18 h 🎉',
    label: 'QR code with an invitation',
  },
};

export const ChangingValue: Story = {
  render: function ChangingValueExample() {
    const [value, setValue] = useState(LINK);
    return (
      <>
        <Field label="Link">
          <Input value={value} onChange={e => setValue(e.target.value)} />
        </Field>
        <QRCode value={value} label="QR code for the link above" />
        {value && (
          <Paragraph mt="2">
            <Link href={value}>{value}</Link>
          </Paragraph>
        )}
      </>
    );
  },
};
