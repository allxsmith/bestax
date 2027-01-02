import { Box, Code, CopyButton, QRCode } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const LINK = 'https://bestax.io';
const sizes = [168, 99, 264] as const;
export default kit({
  name: 'QRCode',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/QRCode',
      code: () => ({ value: () => {}, label: () => {} }),
      of: QRCode,
      when: p => p.value === LINK,
      description:
        'A QR code. This one holds https://bestax.io. Code draws the real one from `value`.',
      axes: { errorCorrection: ['M', 'L', 'Q', 'H'], size: sizes },
      render: v => (
        <QRCode
          value={LINK}
          label="QR code to open bestax.io"
          size={+v.size}
          errorCorrection={v.errorCorrection as 'M'}
        />
      ),
      toVariant: p => ({
        size: String(p.size ?? 168),
        errorCorrection: p.errorCorrection ?? 'M',
      }),
    },
  ],
  examples: [
    {
      title: 'Open on a phone',
      render: () => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <QRCode
            value={LINK}
            label="QR code to open this page on your phone"
          />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 600, color: 'var(--bulma-text-strong)' }}>
              Take it with you
            </p>
            <p>Scan the code to open this page on your phone.</p>
          </div>
        </div>
      ),
    },
    {
      title: 'Two-step sign in',
      note: 'The setup key sits below the code, for people who cannot scan it.',
      render: () => (
        <Box>
          <p style={{ marginBottom: 12 }}>
            Scan this with your authenticator app, or type in the setup key.
          </p>
          <QRCode
            value={LINK}
            label="QR code to set up your authenticator app"
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginTop: 12,
            }}
          >
            <Code>DEMO KEY 2468</Code>
            <CopyButton
              value="DEMO KEY 2468"
              size="small"
              labels={{ copy: 'Copy key' }}
            />
          </div>
        </Box>
      ),
    },
  ],
  docs: {
    summary: 'Draws a link or a short text as a QR code for a phone camera.',
    anatomy: [
      [
        'margin',
        'The white space around the code. A camera needs it, so nothing goes on it.',
      ],
      [
        'code',
        'The black squares. They come from `value` and are only a sample here.',
      ],
    ],
    usage: [
      '`size` is the width in pixels with the margin. The code lands on whole pixels, so it may be a little smaller or larger.',
      '`errorCorrection` is how much of the code can be dirty or covered and still scan: L about 7%, M 15%, Q 25% and H 30%. Higher needs more squares.',
      'The sample holds https://bestax.io. The longer the text, the finer the squares.',
    ],
    dos: [
      'Put the link or the key beside it as text.',
      'Keep it at 99 pixels or larger, and larger for long text.',
    ],
    donts: [
      "Don't recolor it or put it on a pattern. It stays black on white in dark mode too.",
      "Don't show it on a phone as the only way. People cannot scan their own screen.",
    ],
    a11y: [
      'Give it a name that says what it is for, with `label`.',
      'The name is not a way to use the code. Always offer the link or the key as text.',
      'It keeps its black and white in forced colors.',
    ],
    props: ['value', 'size', 'errorCorrection', 'label'],
  },
});
