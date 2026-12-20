import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import {
  Block,
  Box,
  Fieldset,
  LocaleProvider,
  Paragraph,
  Select,
  Switch,
} from '@allxsmith/bestax-bulma';
import { Composer } from './Composer';
import { Markdown } from './Markdown';
import { useChat } from './useChat';
import { scriptedAdapter } from './chat/scripted';

/** A `File` such as one the user just attached. */
const attached = (name: string, type: string, bytes: number) =>
  new File([new Uint8Array(bytes)], name, { type });

/** An upload's progress, moving up to 100 and starting again. */
function useProgress(step = 4, every = 120) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setProgress(current => (current >= 100 ? 0 : current + step)),
      every
    );
    return () => clearInterval(timer);
  }, [step, every]);
  return progress;
}

const meta: Meta<typeof Composer> = {
  title: 'AI/Composer',
  component: Composer,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The box where someone writes a message to a model and sends it, with the files they attach. It grows with the text on TextArea’s autosize; Enter sends and Shift+Enter adds a line; its one submit button is Send, and Stop while a reply streams. Files come from its file button, a paste or a drop anywhere on it, each shown as a FileCard with a remove button. Styled by the AI kit’s stylesheet.',
      },
    },
  },
  args: {
    placeholder: 'Ask anything',
    onSubmit: fn(),
    onStop: fn(),
  },
  argTypes: {
    value: {
      control: 'text',
      description: 'The text, to control it, with onChange',
    },
    defaultValue: {
      control: 'text',
      description: 'The text to start with, when the composer holds it',
    },
    onChange: {
      control: false,
      description: 'Called with the new text, and an empty string once sent',
    },
    files: {
      control: false,
      description: 'The attached files, to control them, with onFilesChange',
    },
    defaultFiles: {
      control: false,
      description: 'The files to start with, when the composer holds them',
    },
    onFilesChange: {
      control: false,
      description: 'Called with the whole list each time it changes',
    },
    onSubmit: {
      control: false,
      description:
        'Called with { text, files } on Enter or Send; preventDefault keeps the draft',
    },
    isStreaming: {
      control: 'boolean',
      description: 'A reply is on its way: the submit button becomes Stop',
    },
    onStop: {
      control: false,
      description: 'Stops the reply, from the Stop button',
    },
    submitKey: {
      control: 'inline-radio',
      options: ['enter', 'mod+enter'],
      description: 'The key that sends: Enter, or Ctrl/⌘ with Enter',
    },
    minRows: {
      control: { type: 'number', min: 1, max: 10 },
      description: 'The fewest lines the text box shows (default 1)',
    },
    maxRows: {
      control: { type: 'number', min: 1, max: 20 },
      description: 'The most lines it grows to before it scrolls (default 8)',
    },
    toolbar: {
      control: false,
      description: 'Shown between the file button and the submit button',
    },
    allowFiles: {
      control: 'boolean',
      description:
        'Takes files from its button, a paste or a drop (default on)',
    },
    accept: {
      control: 'text',
      description: 'The kinds of file it takes, as an input’s accept',
    },
    maxSize: {
      control: 'number',
      description: 'The largest file it takes, in bytes',
    },
    maxFiles: {
      control: 'number',
      description: 'How many files it holds at most',
    },
    onReject: {
      control: false,
      description: 'Called with the files a pick, paste or drop refused',
    },
    fileCardProps: {
      control: false,
      description: 'Props for each attachment’s FileCard, or a function of it',
    },
    labels: {
      control: 'object',
      description: 'Translations for the text the composer adds',
    },
    disabled: {
      control: 'boolean',
      description:
        'Disables the text box and the buttons, and takes no files; a disabled Fieldset does too',
    },
    placeholder: {
      control: 'text',
      description: 'Shown in the empty text box',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Composer>;

/**
 * Type and press Enter to send, or Shift+Enter for a new line. Send is
 * unavailable until there's something to send.
 */
export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole('button', { name: 'Send' });
    await expect(send).toHaveAttribute('aria-disabled', 'true');
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Message' }),
      'Plan a weekend{Shift>}{Enter}{/Shift}in Lisbon{Enter}'
    );
    await expect(args.onSubmit).toHaveBeenCalledWith(
      { text: 'Plan a weekend\nin Lisbon', files: [] },
      expect.anything()
    );
    await expect(canvas.getByRole('textbox')).toHaveValue('');
  },
};

/** While a reply streams, the submit button is Stop. */
export const Streaming: Story = {
  args: { isStreaming: true, defaultValue: 'And the next day?' },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Stop' }));
    await expect(args.onStop).toHaveBeenCalled();
  },
};

/**
 * With useChat, on a scripted reply: the composer hands `send` the text and
 * the files, shows Stop while the reply streams, and calls `stop`.
 */
export const WithUseChat: Story = {
  render: function WithUseChatStory(args) {
    const { messages, status, send, stop } = useChat({
      adapter: scriptedAdapter({
        reply: () =>
          "Here's a **short answer**, streamed a few words at a time, so there's time to press Stop before it ends.",
        delay: 60,
      }),
    });
    return (
      <Box>
        <Block role="log">
          {messages.map(message =>
            message.parts.map(part =>
              part.type === 'text' ? (
                message.role === 'user' ? (
                  <Paragraph key={part.id} textWeight="semibold">
                    {part.text}
                  </Paragraph>
                ) : (
                  <Markdown
                    key={part.id}
                    content={part.text}
                    isStreaming={part.state === 'streaming'}
                  />
                )
              ) : null
            )
          )}
        </Block>
        <Composer
          {...args}
          onSubmit={send}
          isStreaming={status === 'submitted' || status === 'streaming'}
          onStop={stop}
        />
      </Box>
    );
  },
};

/**
 * Files from the paper clip, a paste or a drop anywhere on the composer, each
 * a FileCard with a remove button. This one takes images and PDFs up to
 * 5 MB, three at most: a file that doesn't fit is refused, in words.
 */
export const Attachments: Story = {
  args: {
    accept: 'image/*,.pdf',
    maxSize: 5_000_000,
    maxFiles: 3,
    defaultValue: 'Summarize these',
    defaultFiles: [
      attached('quarterly-report.pdf', 'application/pdf', 1_284_000),
      attached('chart.png', 'image/png', 48_000),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('list', { name: 'Attachments' })
    ).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove quarterly-report.pdf' })
    );
    await expect(
      canvas.getByRole('button', { name: 'Remove chart.png' })
    ).toHaveFocus();
  },
};

/** An upload that starts as soon as a file is attached, through fileCardProps. */
export const Uploading: Story = {
  render: function UploadingStory(args) {
    const progress = useProgress();
    return (
      <Composer
        {...args}
        defaultFiles={[
          attached('site-photos.zip', 'application/zip', 18_400_000),
          attached('logo.png', 'image/png', 912_000),
        ]}
        fileCardProps={file =>
          file.name === 'logo.png'
            ? { error: 'The server refused it.' }
            : { isUploading: true, progress }
        }
      />
    );
  },
};

/**
 * The toolbar holds the app's own controls, such as a tool toggle and a model
 * menu, between the paper clip and Send.
 */
export const Toolbar: Story = {
  render: function ToolbarStory(args) {
    const [search, setSearch] = useState(false);
    return (
      <Composer
        {...args}
        toolbar={
          <>
            <Switch
              size="small"
              checked={search}
              onChange={event => setSearch(event.target.checked)}
            >
              Search the web
            </Switch>
            <Select size="small" aria-label="Model">
              <option value="fast">Fast</option>
              <option value="thorough">Thorough</option>
            </Select>
          </>
        }
      />
    );
  },
};

/** Ctrl+Enter, or ⌘+Enter on a Mac, sends; Enter adds a line. */
export const ModEnter: Story = {
  args: { submitKey: 'mod+enter', minRows: 3 },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'One{Enter}two');
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await expect(args.onSubmit).toHaveBeenCalledWith(
      { text: 'One\ntwo', files: [] },
      expect.anything()
    );
  },
};

/** No paper clip, and no files from a paste or a drop. */
export const TextOnly: Story = {
  args: { allowFiles: false },
};

/** Disabled: the text box and the buttons, and no files. */
export const Disabled: Story = {
  args: {
    disabled: true,
    defaultValue: 'Waiting for the connection',
    defaultFiles: [attached('notes.txt', 'text/plain', 1_200)],
  },
};

/**
 * Inside a disabled Fieldset, with no `disabled` of its own, it's disabled
 * the same way: the box dims and the file has no remove button.
 */
export const InADisabledFieldset: Story = {
  render: args => (
    <Fieldset legend="Chat" disabled>
      <Composer {...args} />
    </Fieldset>
  ),
  args: {
    defaultValue: 'Waiting for the connection',
    defaultFiles: [attached('notes.txt', 'text/plain', 1_200)],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('textbox')).toBeDisabled();
    await expect(
      canvas.queryByRole('button', { name: /^Remove/ })
    ).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Send' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  },
};

/** Its words in German, and the file sizes in the LocaleProvider’s locale. */
export const Localized: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <Composer {...args} />
    </LocaleProvider>
  ),
  args: {
    placeholder: 'Frag etwas',
    defaultFiles: [attached('bericht.pdf', 'application/pdf', 1_284_000)],
    labels: {
      message: 'Nachricht',
      send: 'Senden',
      stop: 'Anhalten',
      attach: 'Dateien anhängen',
      attachments: 'Anhänge',
      drop: 'Zum Anhängen ablegen',
      added: files =>
        files.length === 1
          ? `${files[0].name} angehängt`
          : `${files.length} Dateien angehängt`,
      removed: file => `${file.name} entfernt`,
    },
    fileCardProps: { labels: { remove: name => `${name} entfernen` } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('textbox', { name: 'Nachricht' })
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('button', { name: 'bericht.pdf entfernen' })
    ).toBeInTheDocument();
  },
};
