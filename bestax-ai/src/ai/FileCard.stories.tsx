import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Dropzone,
  Group,
  LocaleProvider,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { FileCard, type FileCardFile } from './FileCard';

const REPORT: FileCardFile = {
  name: 'quarterly-report.pdf',
  size: 1_284_000,
  mediaType: 'application/pdf',
  url: 'https://example.com/files/quarterly-report.pdf',
};

// The Storybook's own picture, which it serves under /img/.
const PHOTO: FileCardFile = {
  name: 'fjord.jpg',
  size: 214_000,
  mediaType: 'image/jpeg',
  url: '/img/sample-fjord-3by2.jpg',
};

const NOTES: FileCardFile = {
  name: 'meeting-notes.md',
  size: 3_400,
  mediaType: 'text/markdown',
  url: 'data:text/markdown;base64,IyBOb3Rlcwo=',
};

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

const meta: Meta<typeof FileCard> = {
  title: 'AI/FileCard',
  component: FileCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A file in a chat, with its name, kind and size: an attachment in the composer, with a remove button, upload progress and an error in words, or in a sent message, where a file with a URL is a link that opens or downloads it. An image shows its thumbnail. The size is written in the LocaleProvider’s locale. Styled by the AI kit’s stylesheet.',
      },
    },
  },
  args: {
    file: REPORT,
  },
  argTypes: {
    file: {
      control: 'object',
      description:
        'The file: a File, or a stored one with its name, size, media type and URL',
    },
    onRemove: {
      control: false,
      description: 'Shows a remove button, named for the file, which calls it',
    },
    onOpen: {
      control: false,
      description:
        'Called when the card is opened; makes the name a button when there’s no link',
    },
    isUploading: {
      control: 'boolean',
      description: 'Shows a progress bar named for the file, and no link yet',
    },
    progress: {
      control: { type: 'range', min: 0, max: 100 },
      description:
        'How much of the upload is done, 0 to 100 (indeterminate if unset)',
    },
    error: {
      control: 'text',
      description: 'What went wrong, in words; true says “Upload failed”',
    },
    download: {
      control: 'boolean',
      description: 'Downloads the file rather than opening it',
    },
    linkTarget: {
      control: 'inline-radio',
      options: ['_blank', '_self'],
      description: 'Where the link opens (default a new tab)',
    },
    showThumbnail: {
      control: 'boolean',
      description: 'Shows an image’s thumbnail (default on)',
    },
    alt: {
      control: 'text',
      description:
        'Describes the thumbnail (default empty, as the name says it)',
    },
    icon: {
      control: false,
      description:
        'Drawn in place of the document icon for a file with no thumbnail',
    },
    labels: {
      control: 'object',
      description: 'Translations for the text the card adds',
    },
  },
};

export default meta;
type Story = StoryObj<typeof FileCard>;

/** A file in a sent message: a link that opens it in a new tab. */
export const Default: Story = {};

/** An image shows its thumbnail, with the name beside it. */
export const Image: Story = {
  args: { file: PHOTO },
};

/**
 * Attachments in the composer, each with a remove button: one uploading, one
 * whose upload failed, and one ready. Tab to a remove button and press Enter.
 */
export const InTheComposer: Story = {
  render: function InTheComposerStory() {
    const progress = useProgress();
    const [files, setFiles] = useState(() => [
      {
        id: 'a',
        file: attached('budget.xlsx', '', 48_200),
        state: 'uploading',
      },
      {
        id: 'b',
        file: attached('logo.png', 'image/png', 912_000),
        state: 'failed',
      },
      {
        id: 'c',
        file: attached('brief.pdf', 'application/pdf', 2_400_000),
        state: 'ready',
      },
    ]);
    return (
      <Group gap="2" flexWrap="wrap">
        {files.map(item => (
          <FileCard
            key={item.id}
            file={item.file}
            isUploading={item.state === 'uploading'}
            progress={progress}
            error={
              item.state === 'failed' ? 'The server refused it.' : undefined
            }
            onRemove={() =>
              setFiles(current => current.filter(other => other !== item))
            }
          />
        ))}
      </Group>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const remove = canvas.getByRole('button', { name: 'Remove brief.pdf' });
    await expect(
      canvas.getByRole('progressbar', { name: 'Uploading budget.xlsx' })
    ).toBeInTheDocument();
    await expect(canvas.getByText('The server refused it.')).toBeVisible();
    remove.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.queryByText('brief.pdf')).toBeNull();
  },
};

/** Uploading with known progress, and with none (indeterminate). */
export const Uploading: Story = {
  render: args => (
    <Group gap="2" flexWrap="wrap">
      <FileCard {...args} isUploading progress={40} />
      <FileCard {...args} file={PHOTO} isUploading />
    </Group>
  ),
  args: { onRemove: () => {} },
};

/** A failed upload says so in words, not only with the red border. */
export const Failed: Story = {
  render: args => (
    <Group gap="2" flexWrap="wrap">
      <FileCard {...args} error />
      <FileCard {...args} error="Files over 20 MB can’t be sent." />
    </Group>
  ),
  args: { onRemove: () => {} },
};

/**
 * A file the card downloads rather than opens, from a path on the site. A
 * `data:` URL always downloads, since a browser won't open one in a tab. An
 * absolute URL opens in a new tab whatever `download` says, as a browser
 * opens a file on another site.
 */
export const Download: Story = {
  render: args => (
    <Group gap="2" flexWrap="wrap">
      <FileCard {...args} file={PHOTO} download />
      <FileCard {...args} file={NOTES} />
      <FileCard {...args} download />
    </Group>
  ),
  play: async ({ canvasElement }) => {
    const links = within(canvasElement).getAllByRole('link');
    await expect(links[0]).toHaveAttribute('download', 'fjord.jpg');
    await expect(links[1]).toHaveAttribute('download', 'meeting-notes.md');
    await expect(links[2]).not.toHaveAttribute('download');
  },
};

/**
 * `onOpen` with no URL makes the name a button, such as to preview a file the
 * user attached before it's sent.
 */
export const Openable: Story = {
  render: function OpenableStory() {
    const [opened, setOpened] = useState(0);
    return (
      <>
        <FileCard
          file={attached('screenshot.png', 'image/png', 182_000)}
          onOpen={() => setOpened(count => count + 1)}
          onRemove={() => {}}
        />
        <Paragraph mt="3" aria-live="polite">
          Opened {opened} {opened === 1 ? 'time' : 'times'}
        </Paragraph>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole('button', { name: 'screenshot.png' })
    );
    await expect(canvas.getByText('Opened 1 time')).toBeInTheDocument();
  },
};

/** A long name is cut short with an ellipsis; its kind still shows. */
export const LongName: Story = {
  args: {
    file: {
      ...REPORT,
      name: 'board-meeting-minutes-and-follow-up-actions-final-v3-signed.pdf',
    },
    onRemove: () => {},
  },
};

/** The size in the LocaleProvider's locale, and the card's words translated. */
export const Localized: Story = {
  render: args => (
    <LocaleProvider locale="de-DE">
      <FileCard
        {...args}
        onRemove={() => {}}
        labels={{
          remove: name => `${name} entfernen`,
          newTab: '(öffnet in einem neuen Tab)',
        }}
      />
    </LocaleProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('1,3 MB', { exact: false })).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'quarterly-report.pdf entfernen' })
    ).toBeInTheDocument();
  },
};

/**
 * Dropzone picks and checks the files, and with its own list off, FileCards
 * show them.
 */
export const WithDropzone: Story = {
  render: function WithDropzoneStory() {
    const [files, setFiles] = useState<File[]>([]);
    return (
      <>
        <Dropzone
          label="Attachments"
          multiple
          files={files}
          onFilesChange={setFiles}
          showFileList={false}
        />
        <Group gap="2" flexWrap="wrap" mt="3">
          {files.map(file => (
            <FileCard
              key={`${file.name}:${file.size}:${file.lastModified}`}
              file={file}
              onRemove={() =>
                setFiles(current => current.filter(other => other !== file))
              }
            />
          ))}
        </Group>
      </>
    );
  },
};
