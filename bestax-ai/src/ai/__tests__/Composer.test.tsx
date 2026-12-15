import React, { createRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Button,
  ConfigProvider,
  Fieldset,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import {
  Composer,
  type ComposerProps,
  type ComposerSubmission,
} from '../Composer';

// jsdom has no DataTransfer, so a drop or a paste carries a plain object
// with the parts the composer reads, as a browser's would: its `types`, its
// `items` and its `files`.

const file = (name: string, type: string, size = 100, lastModified = 1) =>
  new File([new Uint8Array(size)], name, { type, lastModified });
const pdf = (name = 'report.pdf', size = 100) =>
  file(name, 'application/pdf', size);
const png = (name = 'photo.png', size = 100) => file(name, 'image/png', size);

interface TransferOptions {
  /** Files that are really folders. */
  folders?: File[];
  /** Whether it lists `items`, as browsers do; without, only `files`. */
  items?: boolean;
}

/** What a drop or a paste of `files` carries. */
const transfer = (
  files: File[],
  { folders = [], items = true }: TransferOptions = {}
) => ({
  types: ['Files'],
  files,
  // A browser's paste carries no text with files it copied alone.
  getData: () => '',
  ...(items
    ? {
        items: files.map(f => ({
          kind: 'file',
          type: f.type,
          getAsFile: () => f,
          webkitGetAsEntry: () => ({ isDirectory: folders.includes(f) }),
        })),
      }
    : {}),
});

/** What a drag of files carries while it's over the composer. */
const dragging = { types: ['Files'], items: [{ kind: 'file', type: '' }] };

const rootOf = (container: HTMLElement) =>
  container.querySelector('.composer') as HTMLElement;
const boxOf = (container: HTMLElement) =>
  container.querySelector('.composer-box') as HTMLElement;
const inputOf = (container: HTMLElement) =>
  container.querySelector('input[type="file"]') as HTMLInputElement;
const textbox = () => screen.getByRole('textbox') as HTMLTextAreaElement;
const submitButton = () =>
  screen.getByRole('button', { name: /^(Send|Stop)$/ }) as HTMLButtonElement;
const attached = () =>
  screen
    .queryAllByRole('listitem')
    .map(item => item.querySelector('.file-card-name')?.textContent);
const refusals = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll('.composer-rejections .help'),
    p => p.textContent
  );

/** A pick: the browser puts the picked files in the input, then fires change. */
const pick = (container: HTMLElement, files: File[]) => {
  const input = inputOf(container);
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: files,
  });
  fireEvent.change(input);
};

const drop = (
  container: HTMLElement,
  files: File[],
  options?: TransferOptions
) =>
  fireEvent.drop(boxOf(container), {
    dataTransfer: transfer(files, options),
  });

/**
 * What the composer's status region has said, once its delay has passed.
 * Each FileCard has a region of its own, for its error.
 */
const spoken = () => {
  act(() => {
    vi.advanceTimersByTime(100);
  });
  const region = document.querySelector('.composer > [role="status"]');
  return Array.from(region?.children ?? [], said => said.textContent).join(' ');
};

const renderComposer = (props: Partial<ComposerProps> = {}) =>
  render(<Composer {...props} />);

describe('Composer', () => {
  describe('the text box', () => {
    it('is a textarea named Message, on TextArea’s autosize from one line to eight', () => {
      const { container } = renderComposer({ placeholder: 'Ask anything' });
      const box = textbox();
      expect(box.tagName).toBe('TEXTAREA');
      expect(box).toHaveAccessibleName('Message');
      expect(box).toHaveAttribute('placeholder', 'Ask anything');
      expect(box).toHaveClass('textarea', 'has-auto-size', 'composer-input');
      expect(box.style.getPropertyValue('--bulma-textarea-min-height')).toBe(
        'calc(1 * 1lh + 2 * var(--bulma-textarea-padding) + 2 * var(--bulma-control-border-width))'
      );
      expect(box.style.getPropertyValue('--bulma-textarea-max-height')).toBe(
        'calc(8 * 1lh + 2 * var(--bulma-textarea-padding) + 2 * var(--bulma-control-border-width))'
      );
      expect(box).toHaveAttribute('enterkeyhint', 'send');
      expect(rootOf(container)).toHaveClass('composer');
    });

    it('takes minRows and maxRows', () => {
      renderComposer({ minRows: 2, maxRows: 4 });
      expect(
        textbox().style.getPropertyValue('--bulma-textarea-min-height')
      ).toContain('calc(2 * 1lh');
      expect(
        textbox().style.getPropertyValue('--bulma-textarea-max-height')
      ).toContain('calc(4 * 1lh');
    });

    it('is named by aria-label or aria-labelledby when given one', () => {
      const { rerender } = render(<Composer aria-label="Ask the assistant" />);
      expect(textbox()).toHaveAccessibleName('Ask the assistant');
      rerender(
        <>
          <h2 id="title">Reply to Sam</h2>
          <Composer aria-labelledby="title" />
        </>
      );
      expect(textbox()).toHaveAccessibleName('Reply to Sam');
      expect(textbox()).not.toHaveAttribute('aria-label');
    });

    it('keeps its name for an empty aria-label, as an empty label keeps the English', () => {
      render(<Composer aria-label="" />);
      expect(textbox()).toHaveAccessibleName('Message');
    });

    it('forwards its ref to the textarea', () => {
      const ref = createRef<HTMLTextAreaElement>();
      render(<Composer ref={ref} />);
      expect(ref.current).toBe(textbox());
    });

    it('holds the text, from defaultValue, and reports each change', async () => {
      const onChange = vi.fn();
      renderComposer({ defaultValue: 'Hi', onChange });
      await userEvent.type(textbox(), '!');
      expect(textbox()).toHaveValue('Hi!');
      expect(onChange).toHaveBeenLastCalledWith('Hi!');
    });

    it('shows the text it’s given, when controlled', async () => {
      const onChange = vi.fn();
      const { rerender } = render(<Composer value="One" onChange={onChange} />);
      await userEvent.type(textbox(), 'x');
      expect(onChange).toHaveBeenLastCalledWith('Onex');
      expect(textbox()).toHaveValue('One');
      rerender(<Composer value="Two" onChange={onChange} />);
      expect(textbox()).toHaveValue('Two');
    });

    it('passes the app’s own key and paste handlers, and its description', () => {
      const onKeyDown = vi.fn();
      const onPaste = vi.fn();
      render(
        <>
          <p id="hint">Answers can be wrong.</p>
          <Composer
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            aria-describedby="hint"
          />
        </>
      );
      fireEvent.keyDown(textbox(), { key: 'a' });
      fireEvent.paste(textbox(), { clipboardData: { types: [] } });
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(textbox()).toHaveAccessibleDescription('Answers can be wrong.');
    });
  });

  describe('sending', () => {
    it('sends the text with the Send button, then empties itself', async () => {
      const onSubmit = vi.fn();
      const onChange = vi.fn();
      renderComposer({ onSubmit, onChange });
      await userEvent.type(textbox(), 'Hello');
      await userEvent.click(submitButton());
      expect(onSubmit).toHaveBeenCalledTimes(1);
      const [submission, event] = onSubmit.mock.calls[0];
      expect(submission).toEqual({ text: 'Hello', files: [] });
      expect(event.type).toBe('click');
      expect(textbox()).toHaveValue('');
      expect(onChange).toHaveBeenLastCalledWith('');
    });

    it('sends on Enter, and adds a line on Shift+Enter', async () => {
      const onSubmit = vi.fn();
      renderComposer({ onSubmit });
      await userEvent.type(textbox(), 'One{Shift>}{Enter}{/Shift}two');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(textbox()).toHaveValue('One\ntwo');
      await userEvent.keyboard('{Enter}');
      expect(onSubmit).toHaveBeenCalledWith(
        { text: 'One\ntwo', files: [] },
        expect.anything()
      );
      expect(textbox()).toHaveValue('');
    });

    it.each([
      ['Ctrl', { ctrlKey: true }],
      ['⌘', { metaKey: true }],
    ])('sends on %s+Enter as well', (_, modifier) => {
      const onSubmit = vi.fn();
      renderComposer({ onSubmit, defaultValue: 'Hi' });
      fireEvent.keyDown(textbox(), { key: 'Enter', ...modifier });
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('leaves Alt+Enter to the browser', () => {
      const onSubmit = vi.fn();
      renderComposer({ onSubmit, defaultValue: 'Hi' });
      expect(fireEvent.keyDown(textbox(), { key: 'Enter', altKey: true })).toBe(
        true
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('doesn’t send on Enter that ends a word typed with an input method', () => {
      const onSubmit = vi.fn();
      renderComposer({ onSubmit, defaultValue: '日本' });
      expect(
        fireEvent.keyDown(textbox(), { key: 'Enter', isComposing: true })
      ).toBe(true);
      // Safari reports it after the composition has ended, by its key code.
      expect(fireEvent.keyDown(textbox(), { key: 'Enter', keyCode: 229 })).toBe(
        true
      );
      expect(onSubmit).not.toHaveBeenCalled();
      fireEvent.keyDown(textbox(), { key: 'Enter' });
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('sends only on Ctrl or ⌘ with Enter when submitKey is mod+enter', async () => {
      const onSubmit = vi.fn();
      renderComposer({ onSubmit, submitKey: 'mod+enter' });
      expect(textbox()).not.toHaveAttribute('enterkeyhint');
      await userEvent.type(textbox(), 'One{Enter}two');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(textbox()).toHaveValue('One\ntwo');
      await userEvent.keyboard('{Control>}{Enter}{/Control}');
      expect(onSubmit).toHaveBeenCalledWith(
        { text: 'One\ntwo', files: [] },
        expect.anything()
      );
    });

    it('leaves a key the app handled to the app', () => {
      const onSubmit = vi.fn();
      renderComposer({
        onSubmit,
        defaultValue: 'Hi',
        onKeyDown: event => event.preventDefault(),
      });
      fireEvent.keyDown(textbox(), { key: 'Enter' });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('sends nothing with no text and no files, and says the button is unavailable', async () => {
      const onSubmit = vi.fn();
      renderComposer({ onSubmit });
      const send = submitButton();
      expect(send).toHaveAccessibleName('Send');
      expect(send).toHaveAttribute('type', 'button');
      expect(send).toHaveAttribute('aria-disabled', 'true');
      expect(send).toHaveClass('is-disabled', 'composer-submit');
      // Unavailable, not disabled, so it stays in the tab order.
      expect(send).not.toBeDisabled();
      await userEvent.click(send);
      await userEvent.type(textbox(), '   {Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
      await userEvent.type(textbox(), 'x');
      expect(send).not.toHaveAttribute('aria-disabled');
      expect(send).not.toHaveClass('is-disabled');
    });

    it('keeps what was written when onSubmit calls preventDefault', async () => {
      const onSubmit = vi.fn(
        (_: ComposerSubmission, event: React.FormEvent) => {
          event.preventDefault();
        }
      );
      const { container } = renderComposer({ onSubmit });
      pick(container, [pdf()]);
      await userEvent.type(textbox(), 'Keep me{Enter}');
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(textbox()).toHaveValue('Keep me');
      expect(attached()).toEqual(['report.pdf']);
    });

    it('keeps it for a key the browser won’t let be cancelled', () => {
      renderComposer({
        defaultValue: 'Keep me',
        onSubmit: (_, event) => event.preventDefault(),
      });
      fireEvent.keyDown(textbox(), { key: 'Enter', cancelable: false });
      expect(textbox()).toHaveValue('Keep me');
    });

    it('keeps it too when the app prevents the native event', async () => {
      const onSubmit = vi.fn(
        (_: ComposerSubmission, event: React.FormEvent) => {
          event.nativeEvent.preventDefault();
        }
      );
      renderComposer({ onSubmit, defaultValue: 'Keep me' });
      await userEvent.click(submitButton());
      expect(textbox()).toHaveValue('Keep me');
    });

    it('is no form, so a toolbar button doesn’t send, and a form around it isn’t submitted', async () => {
      const onSubmit = vi.fn();
      const onFormSubmit = vi.fn((event: React.FormEvent) =>
        event.preventDefault()
      );
      const { container } = render(
        <form onSubmit={onFormSubmit}>
          <Composer
            defaultValue="Hi"
            onSubmit={onSubmit}
            toolbar={<button>Search the web</button>}
          />
        </form>
      );
      expect(container.querySelectorAll('form')).toHaveLength(1);
      await userEvent.click(
        screen.getByRole('button', { name: 'Search the web' })
      );
      expect(onSubmit).not.toHaveBeenCalled();
      expect(textbox()).toHaveValue('Hi');
      // That button is the app's, a submit button in the app's form.
      expect(onFormSubmit).toHaveBeenCalledTimes(1);
      await userEvent.click(submitButton());
      await userEvent.click(
        screen.getByRole('button', { name: 'Attach files' })
      );
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onFormSubmit).toHaveBeenCalledTimes(1);
      expect(submitButton()).toHaveAttribute('type', 'button');
    });

    it('works with nothing listening', async () => {
      renderComposer();
      await userEvent.type(textbox(), 'Hi{Enter}');
      expect(textbox()).toHaveValue('');
    });

    it('hands useChat’s send what it takes', async () => {
      const send = vi.fn(
        async (_input: string | { text: string; files?: File[] }) => {}
      );
      render(<Composer onSubmit={send} defaultValue="Hello" />);
      await userEvent.click(submitButton());
      expect(send.mock.calls[0][0]).toEqual({ text: 'Hello', files: [] });
    });
  });

  describe('stopping a reply', () => {
    it('turns Send into Stop while a reply streams, which calls onStop', async () => {
      const onStop = vi.fn();
      const onSubmit = vi.fn();
      renderComposer({ isStreaming: true, onStop, onSubmit });
      const stop = submitButton();
      expect(stop).toHaveAccessibleName('Stop');
      expect(stop).not.toHaveAttribute('aria-disabled');
      await userEvent.click(stop);
      expect(onStop).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('lets the next message be written meanwhile, and sends nothing on Enter', async () => {
      const onSubmit = vi.fn();
      renderComposer({ isStreaming: true, onStop: () => {}, onSubmit });
      await userEvent.type(textbox(), 'Next{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(textbox()).toHaveValue('Next');
    });

    it('keeps Send, unavailable, while streaming without onStop', async () => {
      const onSubmit = vi.fn();
      renderComposer({ isStreaming: true, onSubmit, defaultValue: 'Hi' });
      const send = submitButton();
      expect(send).toHaveAccessibleName('Send');
      expect(send).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(send);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('doesn’t send what was written meanwhile when Stop ends the reply at once', async () => {
      const onSubmit = vi.fn();
      function Chat() {
        const [streaming, setStreaming] = useState(true);
        return (
          <Composer
            isStreaming={streaming}
            onSubmit={onSubmit}
            // As useChat's stop does, the status changes before the click
            // is over, so the button is Send by the time it would act.
            // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the test needs the change committed inside the click
            onStop={() => flushSync(() => setStreaming(false))}
          />
        );
      }
      render(<Chat />);
      await userEvent.type(textbox(), 'Next question');
      await userEvent.click(submitButton());
      expect(submitButton()).toHaveAccessibleName('Send');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(textbox()).toHaveValue('Next question');
    });

    it('keeps focus on the one button as it turns from Send to Stop and back', async () => {
      function Chat() {
        const [streaming, setStreaming] = useState(false);
        return (
          <>
            <Composer
              defaultValue="Hi"
              isStreaming={streaming}
              onSubmit={() => setStreaming(true)}
              onStop={() => setStreaming(false)}
            />
          </>
        );
      }
      render(<Chat />);
      const button = submitButton();
      await userEvent.click(button);
      expect(button).toHaveAccessibleName('Stop');
      expect(button).toHaveFocus();
      await userEvent.click(button);
      // Back to Send, with nothing to send, and still focused.
      expect(submitButton()).toBe(button);
      expect(button).toHaveAccessibleName('Send');
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveFocus();
    });
  });

  describe('attachments', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('opens the file picker from a button named Attach files', async () => {
      const { container } = renderComposer({ accept: 'image/*' });
      const input = inputOf(container);
      const click = vi.spyOn(input, 'click');
      const attach = screen.getByRole('button', { name: 'Attach files' });
      expect(attach).toHaveClass('composer-attach');
      await userEvent.click(attach);
      expect(click).toHaveBeenCalledTimes(1);
      // The input is no stop of its own: the button is.
      expect(input).toHaveAttribute('hidden');
      expect(input).toHaveAttribute('tabindex', '-1');
      expect(input).toHaveAttribute('accept', 'image/*');
      expect(input).toHaveAttribute('multiple');
    });

    it('shows each picked file as a FileCard in a named list, and announces it', () => {
      const onFilesChange = vi.fn();
      const { container } = renderComposer({ onFilesChange });
      expect(screen.queryByRole('list')).toBeNull();
      pick(container, [pdf()]);
      const list = screen.getByRole('list', { name: 'Attachments' });
      expect(list).toHaveClass('composer-attachments');
      expect(attached()).toEqual(['report.pdf']);
      expect(
        container.querySelector('.composer-attachment .file-card')
      ).not.toBeNull();
      expect(onFilesChange).toHaveBeenLastCalledWith([
        expect.objectContaining({ name: 'report.pdf' }),
      ]);
      expect(spoken()).toBe('report.pdf attached');
      // The input is emptied, so picking the same file again is a change.
      expect(inputOf(container).value).toBe('');
    });

    it('announces a count when several arrive at once', () => {
      const { container } = render(
        <LocaleProvider locale="en-US">
          <Composer />
        </LocaleProvider>
      );
      pick(container, [pdf(), png()]);
      expect(spoken()).toBe('2 files attached');
    });

    it('ignores a pick of nothing, and a file already attached', () => {
      const onFilesChange = vi.fn();
      const { container } = renderComposer({ onFilesChange });
      pick(container, []);
      expect(onFilesChange).not.toHaveBeenCalled();
      pick(container, [pdf()]);
      pick(container, [pdf()]);
      expect(attached()).toEqual(['report.pdf']);
      expect(onFilesChange).toHaveBeenCalledTimes(1);
      expect(refusals(container)).toEqual([]);
    });

    it('sends the files with the text, then empties the list', async () => {
      const onSubmit = vi.fn();
      const onFilesChange = vi.fn();
      const { container } = renderComposer({ onSubmit, onFilesChange });
      pick(container, [pdf()]);
      // Files alone can be sent.
      expect(submitButton()).not.toHaveAttribute('aria-disabled');
      await userEvent.click(submitButton());
      expect(onSubmit).toHaveBeenCalledWith(
        { text: '', files: [expect.objectContaining({ name: 'report.pdf' })] },
        expect.anything()
      );
      expect(attached()).toEqual([]);
      expect(onFilesChange).toHaveBeenLastCalledWith([]);
    });

    it('hands the app a list of its own after a send, which changing leaves the next composer alone', async () => {
      const lists: File[][] = [];
      const { unmount } = renderComposer({
        defaultFiles: [pdf()],
        onFilesChange: next => lists.push(next),
      });
      await userEvent.click(submitButton());
      const last = lists[lists.length - 1];
      expect(last).toEqual([]);
      last.push(png());
      unmount();
      renderComposer();
      expect(attached()).toEqual([]);
    });

    it('holds the files it’s given, when controlled', () => {
      const onFilesChange = vi.fn();
      const report = pdf();
      const { container, rerender } = render(
        <Composer files={[report]} onFilesChange={onFilesChange} />
      );
      expect(attached()).toEqual(['report.pdf']);
      pick(container, [png()]);
      expect(onFilesChange).toHaveBeenLastCalledWith([
        report,
        expect.any(File),
      ]);
      expect(attached()).toEqual(['report.pdf']);
      rerender(<Composer files={[]} onFilesChange={onFilesChange} />);
      expect(attached()).toEqual([]);
    });

    it('starts with defaultFiles', () => {
      renderComposer({ defaultFiles: [pdf(), png()] });
      expect(attached()).toEqual(['report.pdf', 'photo.png']);
    });

    describe('refusals', () => {
      it('refuses a file accept doesn’t take, and says why', () => {
        const onReject = vi.fn();
        const { container } = renderComposer({
          accept: 'image/*',
          onReject,
        });
        pick(container, [pdf(), png()]);
        expect(attached()).toEqual(['photo.png']);
        expect(onReject).toHaveBeenCalledWith([
          {
            file: expect.objectContaining({ name: 'report.pdf' }),
            code: 'file-invalid-type',
          },
        ]);
        expect(refusals(container)).toEqual([
          "report.pdf: this kind of file can't be attached",
        ]);
        expect(spoken()).toBe(
          "photo.png attached report.pdf: this kind of file can't be attached"
        );
        // The refusal describes the text box, where the user is typing.
        expect(textbox()).toHaveAccessibleDescription(
          "report.pdf: this kind of file can't be attached"
        );
      });

      it('refuses a file over maxSize, with the size in the locale’s words', () => {
        const { container } = render(
          <LocaleProvider locale="en-US">
            <Composer maxSize={1_000_000} />
          </LocaleProvider>
        );
        pick(container, [pdf('big.pdf', 2_000_000)]);
        expect(refusals(container)).toEqual(['big.pdf: larger than 1 MB']);
      });

      it.each([
        [1, 'b.pdf: only one file'],
        [2, 'c.pdf: only 2 files'],
      ])('holds maxFiles %d, refusing the rest', (maxFiles, message) => {
        const onReject = vi.fn();
        const { container } = renderComposer({ maxFiles, onReject });
        expect(inputOf(container).multiple).toBe(maxFiles !== 1);
        pick(
          container,
          [pdf('a.pdf'), pdf('b.pdf'), pdf('c.pdf')].slice(0, maxFiles + 1)
        );
        expect(attached()).toHaveLength(maxFiles);
        expect(refusals(container)).toEqual([message]);
        expect(onReject.mock.calls[0][0][0].code).toBe('too-many-files');
      });

      it('refuses a dropped folder', () => {
        const folder = file('photos', '', 0);
        const { container } = renderComposer();
        drop(container, [folder, pdf()], { folders: [folder] });
        expect(attached()).toEqual(['report.pdf']);
        expect(refusals(container)).toEqual([
          "photos: folders can't be attached",
        ]);
      });

      it('words a refusal with labels.rejected, falling back to English', () => {
        const { container } = renderComposer({
          accept: '.pdf',
          maxSize: 10,
          labels: {
            rejected: ({ file: refused, code }) =>
              code === 'file-too-large' ? `${refused.name} est trop grand` : '',
          },
        });
        pick(container, [pdf('a.pdf', 20), png()]);
        expect(refusals(container)).toEqual([
          'a.pdf est trop grand',
          "photo.png: this kind of file can't be attached",
        ]);
      });

      it('clears the refusals when a file is removed, since that may make room', async () => {
        const { container } = renderComposer({ maxFiles: 1 });
        pick(container, [pdf('a.pdf'), pdf('b.pdf')]);
        expect(refusals(container)).toEqual(['b.pdf: only one file']);
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove a.pdf' })
        );
        expect(refusals(container)).toEqual([]);
        expect(textbox()).not.toHaveAttribute('aria-describedby');
      });

      it('clears the refusals once a message is sent, or the next files arrive', async () => {
        const { container } = renderComposer({ accept: '.pdf' });
        pick(container, [png()]);
        expect(refusals(container)).toHaveLength(1);
        pick(container, [pdf()]);
        expect(refusals(container)).toEqual([]);
        pick(container, [png()]);
        await userEvent.click(submitButton());
        expect(refusals(container)).toEqual([]);
        expect(textbox()).not.toHaveAttribute('aria-describedby');
      });
    });

    describe('removing', () => {
      it('removes a file with its card’s button, announces it, and moves focus to the next', async () => {
        const onFilesChange = vi.fn();
        const { container } = renderComposer({ onFilesChange });
        pick(container, [pdf('a.pdf'), pdf('b.pdf'), pdf('c.pdf')]);
        // What it said as the files arrived is cleared a second later.
        act(() => {
          vi.advanceTimersByTime(1100);
        });
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove a.pdf' })
        );
        expect(attached()).toEqual(['b.pdf', 'c.pdf']);
        expect(onFilesChange).toHaveBeenLastCalledWith([
          expect.objectContaining({ name: 'b.pdf' }),
          expect.objectContaining({ name: 'c.pdf' }),
        ]);
        expect(
          screen.getByRole('button', { name: 'Remove b.pdf' })
        ).toHaveFocus();
        expect(spoken()).toBe('a.pdf removed');
      });

      it('moves focus once an app holding the files drops the file, a while after the click', async () => {
        const a = pdf('a.pdf');
        const b = pdf('b.pdf');
        let dropLater: (() => void) | undefined;
        function Chat() {
          const [files, setFiles] = useState([a, b]);
          return (
            <Composer
              files={files}
              onFilesChange={next => {
                // A new list that still holds the file, while it cancels
                // the file's upload first, say.
                setFiles(current => [...current]);
                dropLater = () => setFiles(next);
              }}
            />
          );
        }
        render(<Chat />);
        const removeA = screen.getByRole('button', { name: 'Remove a.pdf' });
        await userEvent.click(removeA);
        // The announcement renders first, with the file still there.
        expect(removeA).toHaveFocus();
        act(() => dropLater?.());
        expect(attached()).toEqual(['b.pdf']);
        expect(
          screen.getByRole('button', { name: 'Remove b.pdf' })
        ).toHaveFocus();
      });

      it('leaves focus where the user took it while the app was dropping the file', async () => {
        const a = pdf('a.pdf');
        let dropLater: (() => void) | undefined;
        function Chat() {
          const [files, setFiles] = useState([a, pdf('b.pdf')]);
          return (
            <Composer
              files={files}
              onFilesChange={next => {
                dropLater = () => setFiles(next);
              }}
            />
          );
        }
        render(<Chat />);
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove a.pdf' })
        );
        // Back to the text box to write, before the app drops the file.
        await userEvent.click(textbox());
        act(() => dropLater?.());
        expect(attached()).toEqual(['b.pdf']);
        expect(textbox()).toHaveFocus();
      });

      it('leaves focus on the page when the user clicked text that takes none meanwhile', async () => {
        const a = pdf('a.pdf');
        let dropLater: (() => void) | undefined;
        function Chat() {
          const [files, setFiles] = useState([a, pdf('b.pdf')]);
          return (
            <>
              <p>Some text that takes no focus.</p>
              <Composer
                files={files}
                onFilesChange={next => {
                  dropLater = () => setFiles(next);
                }}
              />
            </>
          );
        }
        render(<Chat />);
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove a.pdf' })
        );
        // A click on the page's text, as to read it, then the app drops the
        // file: a Space meant to scroll mustn't remove another one.
        await userEvent.click(
          screen.getByText('Some text that takes no focus.')
        );
        expect(document.body).toHaveFocus();
        act(() => dropLater?.());
        expect(attached()).toEqual(['b.pdf']);
        expect(document.body).toHaveFocus();
      });

      it('hands focus on after a confirm dialog the app showed for the removal closes', async () => {
        const a = pdf('a.pdf');
        function Chat() {
          const [files, setFiles] = useState([a, pdf('b.pdf')]);
          const [pending, setPending] = useState<File[] | null>(null);
          return (
            <>
              <Composer files={files} onFilesChange={setPending} />
              {pending && (
                // A confirm dialog's first button takes focus as it opens.
                <button
                  autoFocus
                  onClick={() => {
                    setFiles(pending);
                    setPending(null);
                  }}
                >
                  Yes, remove
                </button>
              )}
            </>
          );
        }
        render(<Chat />);
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove a.pdf' })
        );
        expect(
          screen.getByRole('button', { name: 'Yes, remove' })
        ).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        expect(attached()).toEqual(['b.pdf']);
        expect(
          screen.getByRole('button', { name: 'Remove b.pdf' })
        ).toHaveFocus();
      });

      it('hands focus to the file that took its place when an earlier removal was still waiting', async () => {
        const [a, b, c, d] = ['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf'].map(name =>
          pdf(name)
        );
        let dropLater: (() => void) | undefined;
        function Chat() {
          const [files, setFiles] = useState([a, b, c, d]);
          return (
            <Composer
              files={files}
              onFilesChange={next => {
                // Drops what each removal took out, all at once, later.
                const gone = files.filter(file => !next.includes(file));
                const before = dropLater;
                dropLater = () => {
                  before?.();
                  setFiles(current =>
                    current.filter(file => !gone.includes(file))
                  );
                };
              }}
            />
          );
        }
        render(<Chat />);
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove a.pdf' })
        );
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove b.pdf' })
        );
        act(() => dropLater?.());
        expect(attached()).toEqual(['c.pdf', 'd.pdf']);
        expect(
          screen.getByRole('button', { name: 'Remove c.pdf' })
        ).toHaveFocus();
      });

      it('watches its own document for the user moving on, and stops once it goes', async () => {
        // A composer in a frame: its document is the frame's, not this one.
        const frame = document.createElement('iframe');
        document.body.append(frame);
        const frameDocument = frame.contentDocument as Document;
        const added = vi.spyOn(frameDocument, 'addEventListener');
        const removed = vi.spyOn(frameDocument, 'removeEventListener');
        function Chat() {
          const [files] = useState([pdf('a.pdf')]);
          // An app that never drops the file, so the removal keeps waiting.
          return <Composer files={files} onFilesChange={() => {}} />;
        }
        const { unmount } = render(<Chat />, {
          container: frameDocument.body.appendChild(
            frameDocument.createElement('div')
          ),
        });
        fireEvent.click(
          frameDocument.querySelector('.file-card-remove') as HTMLElement
        );
        const watched = added.mock.calls
          .filter(([type]) => type === 'focusin' || type === 'pointerdown')
          .map(([type, listener]) => [type, listener]);
        expect(watched.map(([type]) => type)).toEqual([
          'focusin',
          'pointerdown',
        ]);
        unmount();
        for (const [type, listener] of watched) {
          expect(removed).toHaveBeenCalledWith(type, listener, true);
        }
        frame.remove();
      });

      it('moves focus to the one before when the last goes, then to the text box', async () => {
        const { container } = renderComposer();
        pick(container, [pdf('a.pdf'), pdf('b.pdf')]);
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove b.pdf' })
        );
        expect(
          screen.getByRole('button', { name: 'Remove a.pdf' })
        ).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        expect(attached()).toEqual([]);
        expect(textbox()).toHaveFocus();
      });

      it('words the announcement with labels.removed', async () => {
        const { container } = renderComposer({
          labels: { removed: removed => `${removed.name} retiré` },
        });
        pick(container, [pdf()]);
        act(() => {
          vi.advanceTimersByTime(1100);
        });
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove report.pdf' })
        );
        expect(spoken()).toBe('report.pdf retiré');
      });
    });

    describe('pasting', () => {
      it('attaches pasted files rather than pasting text', () => {
        renderComposer();
        const allowed = fireEvent.paste(textbox(), {
          clipboardData: transfer([png('image.png')]),
        });
        expect(allowed).toBe(false);
        expect(attached()).toEqual(['image.png']);
      });

      it('pastes the text, and attaches nothing, when files come with text, as from a spreadsheet', () => {
        renderComposer();
        const clipboard = {
          ...transfer([png('image.png')]),
          types: ['text/plain', 'text/html', 'Files'],
          getData: (type: string) =>
            type === 'text/plain' ? 'Q1\t1200\nQ2\t1350' : '',
        };
        expect(fireEvent.paste(textbox(), { clipboardData: clipboard })).toBe(
          true
        );
        expect(attached()).toEqual([]);
      });

      it('attaches files whose text only names them, as a file manager writes it', () => {
        renderComposer();
        const clipboard = {
          ...transfer([pdf(), png()]),
          types: ['text/plain', 'Files'],
          getData: () => 'report.pdf\r\nphoto.png\n',
        };
        expect(fireEvent.paste(textbox(), { clipboardData: clipboard })).toBe(
          false
        );
        expect(attached()).toEqual(['report.pdf', 'photo.png']);
      });

      it.each([
        ['on lines ended by a lone CR', 'report.pdf\rphoto.png'],
        ['as paths', '/Users/sam/Desktop/report.pdf\n/Users/sam/photo.png'],
        ['as Windows paths', 'C:\\Users\\sam\\report.pdf\r\nC:\\photo.png'],
        [
          'as file:// URLs',
          'file:///home/sam/report.pdf\nfile:///home/sam/photo.png',
        ],
      ])('attaches files a file manager names %s', (_, text) => {
        renderComposer();
        const clipboard = {
          ...transfer([pdf(), png()]),
          types: ['text/plain', 'Files'],
          getData: () => text,
        };
        expect(fireEvent.paste(textbox(), { clipboardData: clipboard })).toBe(
          false
        );
        expect(attached()).toEqual(['report.pdf', 'photo.png']);
      });

      it('reads a file:// URL’s encoded name, and one that isn’t encoded as it is', () => {
        renderComposer();
        const clipboard = {
          ...transfer([pdf('Q1 plan.pdf'), pdf('100%.pdf')]),
          types: ['text/plain', 'Files'],
          getData: () => 'file:///tmp/Q1%20plan.pdf\nfile:///tmp/100%.pdf',
        };
        fireEvent.paste(textbox(), { clipboardData: clipboard });
        expect(attached()).toEqual(['Q1 plan.pdf', '100%.pdf']);
      });

      it('leaves a paste with no files to the browser', () => {
        renderComposer();
        expect(
          fireEvent.paste(textbox(), {
            clipboardData: { types: ['text/plain'], items: [] },
          })
        ).toBe(true);
        expect(fireEvent.paste(textbox())).toBe(true);
        expect(attached()).toEqual([]);
      });

      it('reads the files a clipboard lists only as files', () => {
        renderComposer();
        fireEvent.paste(textbox(), {
          clipboardData: transfer([png()], { items: false }),
        });
        expect(attached()).toEqual(['photo.png']);
      });

      it('skips an item the browser can’t read as a file', () => {
        renderComposer();
        fireEvent.paste(textbox(), {
          clipboardData: {
            types: ['Files'],
            items: [
              { kind: 'file', type: 'image/png', getAsFile: () => null },
              { kind: 'string', type: 'text/plain' },
            ],
          },
        });
        expect(attached()).toEqual([]);
      });
    });

    describe('dropping', () => {
      it('takes files dropped anywhere on the composer, marking it while they’re over it', () => {
        const { container } = renderComposer();
        const root = rootOf(container);
        const box = boxOf(container);
        fireEvent.dragEnter(box, { dataTransfer: dragging });
        expect(root).toHaveClass('is-dragover');
        // Over a part inside it: still over the composer.
        fireEvent.dragEnter(textbox(), { dataTransfer: dragging });
        fireEvent.dragLeave(box, { dataTransfer: dragging });
        expect(root).toHaveClass('is-dragover');
        const over = new Event('dragover', { bubbles: true, cancelable: true });
        Object.assign(over, {
          dataTransfer: { ...dragging, dropEffect: 'none' },
        });
        box.dispatchEvent(over);
        expect(over.defaultPrevented).toBe(true);
        expect((over as unknown as DragEvent).dataTransfer?.dropEffect).toBe(
          'copy'
        );
        expect(container.querySelector('.composer-drop')).toHaveTextContent(
          'Drop files to attach'
        );
        expect(container.querySelector('.composer-drop')).toHaveAttribute(
          'aria-hidden',
          'true'
        );
        expect(drop(container, [pdf()])).toBe(false);
        expect(root).not.toHaveClass('is-dragover');
        expect(attached()).toEqual(['report.pdf']);
      });

      it('unmarks it once the drag leaves', () => {
        const { container } = renderComposer();
        fireEvent.dragEnter(boxOf(container), { dataTransfer: dragging });
        fireEvent.dragLeave(boxOf(container), { dataTransfer: dragging });
        expect(rootOf(container)).not.toHaveClass('is-dragover');
        // One more leave than enter can't go below none.
        fireEvent.dragLeave(boxOf(container), { dataTransfer: dragging });
        fireEvent.dragEnter(boxOf(container), { dataTransfer: dragging });
        expect(rootOf(container)).toHaveClass('is-dragover');
      });

      it('leaves a drag of text to the browser', () => {
        const { container } = renderComposer();
        const text = { types: ['text/plain'] };
        expect(fireEvent.dragEnter(textbox(), { dataTransfer: text })).toBe(
          true
        );
        expect(fireEvent.dragOver(textbox(), { dataTransfer: text })).toBe(
          true
        );
        fireEvent.dragLeave(textbox(), { dataTransfer: text });
        expect(fireEvent.drop(textbox(), { dataTransfer: text })).toBe(true);
        expect(rootOf(container)).not.toHaveClass('is-dragover');
      });
    });

    describe('fileCardProps', () => {
      it('passes the same props to each card', () => {
        const { container } = renderComposer({
          defaultFiles: [png()],
          fileCardProps: {
            showThumbnail: false,
            labels: { remove: name => `${name} entfernen` },
          },
        });
        expect(
          screen.getByRole('button', { name: 'photo.png entfernen' })
        ).toBeInTheDocument();
        expect(container.querySelector('img')).toBeNull();
      });

      it('passes each file its own, such as upload progress', () => {
        renderComposer({
          defaultFiles: [pdf('a.pdf'), pdf('b.pdf')],
          fileCardProps: attachedFile =>
            attachedFile.name === 'a.pdf'
              ? { isUploading: true, progress: 40 }
              : { error: true },
        });
        expect(
          screen.getByRole('progressbar', { name: 'Uploading a.pdf' })
        ).toHaveAttribute('value', '40');
        expect(screen.getByText('Upload failed')).toBeInTheDocument();
      });

      it('keeps the file and the remove button the composer’s', async () => {
        const onRemove = vi.fn();
        renderComposer({
          defaultFiles: [pdf()],
          fileCardProps: { onRemove } as never,
        });
        await userEvent.click(
          screen.getByRole('button', { name: 'Remove report.pdf' })
        );
        expect(onRemove).not.toHaveBeenCalled();
        expect(attached()).toEqual([]);
      });
    });

    it('keys cards apart that share a name, size and time', () => {
      const first = pdf();
      const second = pdf();
      renderComposer({ files: [first, second] });
      expect(attached()).toEqual(['report.pdf', 'report.pdf']);
    });
  });

  describe('allowFiles off', () => {
    it('shows no file button and leaves pastes and drops to the browser', () => {
      const { container } = renderComposer({ allowFiles: false });
      expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull();
      expect(inputOf(container)).toBeNull();
      expect(
        fireEvent.paste(textbox(), { clipboardData: transfer([png()]) })
      ).toBe(true);
      fireEvent.dragEnter(boxOf(container), { dataTransfer: dragging });
      expect(rootOf(container)).not.toHaveClass('is-dragover');
      // The drop is still cancelled, so the browser doesn't open the file.
      expect(drop(container, [png()])).toBe(false);
      expect(attached()).toEqual([]);
    });
  });

  describe('the toolbar', () => {
    it('fills the row between the file button and the submit button', () => {
      const { container } = renderComposer({
        toolbar: <Button size="small">Search the web</Button>,
      });
      const footer = container.querySelector('.composer-footer') as HTMLElement;
      const parts = Array.from(footer.children).filter(
        child => child.tagName !== 'INPUT'
      );
      const names = ['composer-attach', 'composer-toolbar', 'composer-submit'];
      expect(
        parts.map(part => names.find(name => part.classList.contains(name)))
      ).toEqual(names);
      expect(
        screen.getByRole('button', { name: 'Search the web' })
      ).toBeInTheDocument();
    });

    it.each([undefined, null, false])('renders no toolbar for %s', toolbar => {
      const { container } = renderComposer({ toolbar });
      expect(container.querySelector('.composer-toolbar')).toBeNull();
    });
  });

  describe('disabled', () => {
    it('disables the text box and the buttons, shows no remove buttons and takes no files', () => {
      const { container } = renderComposer({
        disabled: true,
        defaultValue: 'Hi',
        defaultFiles: [pdf()],
      });
      expect(rootOf(container)).toHaveClass('is-disabled');
      expect(textbox()).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Attach files' })
      ).toBeDisabled();
      expect(submitButton()).toBeDisabled();
      expect(inputOf(container)).toBeDisabled();
      expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
      const over = new Event('dragover', { bubbles: true, cancelable: true });
      Object.assign(over, {
        dataTransfer: { ...dragging, dropEffect: 'copy' },
      });
      boxOf(container).dispatchEvent(over);
      expect((over as unknown as DragEvent).dataTransfer?.dropEffect).toBe(
        'none'
      );
      fireEvent.dragEnter(boxOf(container), { dataTransfer: dragging });
      expect(rootOf(container)).not.toHaveClass('is-dragover');
      expect(drop(container, [png()])).toBe(false);
      expect(attached()).toEqual(['report.pdf']);
    });

    it('follows a disabled Fieldset: dims the box, sends nothing and shows no remove buttons', () => {
      const onSubmit = vi.fn();
      const { container } = render(
        <Fieldset disabled legend="Chat">
          <Composer
            defaultValue="Hi"
            defaultFiles={[pdf()]}
            onSubmit={onSubmit}
          />
        </Fieldset>
      );
      expect(rootOf(container)).toHaveClass('is-disabled');
      expect(textbox()).toBeDisabled();
      expect(inputOf(container)).toBeDisabled();
      expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
      expect(submitButton()).toHaveAttribute('aria-disabled', 'true');
      expect(submitButton()).toHaveClass('is-disabled');
      fireEvent.keyDown(textbox(), { key: 'Enter' });
      expect(onSubmit).not.toHaveBeenCalled();
      expect(textbox()).toHaveValue('Hi');
      expect(
        fireEvent.paste(textbox(), { clipboardData: transfer([png()]) })
      ).toBe(true);
      drop(container, [png()]);
      expect(attached()).toEqual(['report.pdf']);
    });

    it('keeps an explicit disabled={false} over a disabled Fieldset, though the browser disables its controls', () => {
      const { container } = render(
        <Fieldset disabled legend="Chat">
          <Composer disabled={false} defaultFiles={[pdf()]} />
        </Fieldset>
      );
      expect(rootOf(container)).not.toHaveClass('is-disabled');
      expect(
        screen.getByRole('button', { name: 'Remove report.pdf' })
      ).toBeDisabled();
      expect(textbox()).toBeDisabled();
      // The text box is disabled, so it still takes no files.
      expect(
        fireEvent.paste(textbox(), { clipboardData: transfer([png()]) })
      ).toBe(true);
      drop(container, [png()]);
      expect(attached()).toEqual(['report.pdf']);
    });

    it('takes no files in a plain disabled <fieldset>, which it asks its text box about', () => {
      const { container } = render(
        <fieldset disabled>
          <Composer defaultFiles={[pdf()]} />
        </fieldset>
      );
      expect(textbox()).toBeDisabled();
      // A plain fieldset gives it no context, so it isn't dimmed.
      expect(rootOf(container)).not.toHaveClass('is-disabled');
      expect(
        fireEvent.paste(textbox(), { clipboardData: transfer([png()]) })
      ).toBe(true);
      drop(container, [png()]);
      expect(attached()).toEqual(['report.pdf']);
    });
  });

  describe('labels', () => {
    it('replaces each word it adds, and keeps the English for an empty one', async () => {
      const { container } = renderComposer({
        isStreaming: true,
        onStop: () => {},
        labels: {
          message: 'Nachricht',
          stop: 'Anhalten',
          attach: 'Dateien anhängen',
          attachments: 'Anhänge',
          drop: 'Zum Anhängen ablegen',
          added: files => `${files.length} angehängt`,
          send: '',
        },
      });
      expect(textbox()).toHaveAccessibleName('Nachricht');
      expect(screen.getByRole('button', { name: 'Anhalten' })).toHaveAttribute(
        'type',
        'button'
      );
      expect(
        screen.getByRole('button', { name: 'Dateien anhängen' })
      ).toBeInTheDocument();
      expect(container.querySelector('.composer-drop')).toHaveTextContent(
        'Zum Anhängen ablegen'
      );
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        pick(container, [pdf()]);
        expect(
          screen.getByRole('list', { name: 'Anhänge' })
        ).toBeInTheDocument();
        expect(spoken()).toBe('1 angehängt');
      } finally {
        vi.useRealTimers();
      }
    });

    it('keeps the English for a function that returns nothing', () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const { container } = renderComposer({
          labels: { added: () => '', send: 'Senden' },
        });
        pick(container, [pdf()]);
        expect(spoken()).toBe('report.pdf attached');
        expect(
          screen.getByRole('button', { name: 'Senden' })
        ).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('the root', () => {
    it('is a form with the helper props, className and style; the other attributes go on the textarea', () => {
      const { container } = renderComposer({
        className: 'mine',
        style: { maxWidth: '40rem' },
        m: '2',
        textColor: 'primary',
        name: 'prompt',
        maxLength: 2000,
      });
      const root = rootOf(container);
      expect(root).toHaveClass('composer', 'mine', 'm-2', 'has-text-primary');
      expect(root.style.maxWidth).toBe('40rem');
      expect(textbox()).toHaveAttribute('name', 'prompt');
      expect(textbox()).toHaveAttribute('maxlength', '2000');
      expect(root).not.toHaveAttribute('name');
    });

    it('takes a background color', () => {
      const { container } = renderComposer({ bgColor: 'light' });
      expect(rootOf(container)).toHaveClass('has-background-light');
    });

    it('prefixes every class with the ConfigProvider’s classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Composer
            defaultFiles={[pdf()]}
            toolbar={<span>Tools</span>}
            accept=".png"
          />
        </ConfigProvider>
      );
      const root = container.firstChild as HTMLElement;
      expect(root).toHaveClass('bestax-composer');
      expect(root).not.toHaveClass('composer');
      for (const part of [
        'composer-box',
        'composer-attachments',
        'composer-attachment',
        'composer-input',
        'composer-footer',
        'composer-attach',
        'composer-toolbar',
        'composer-submit',
        'composer-drop',
        'textarea',
        'file-card',
      ]) {
        expect(container.querySelector(`.bestax-${part}`)).not.toBeNull();
        expect(container.querySelector(`.${part}`)).toBeNull();
      }
      pick(container, [pdf('b.pdf')]);
      expect(
        container.querySelector(
          '.bestax-composer-rejections .bestax-help.bestax-is-danger'
        )
      ).not.toBeNull();
      fireEvent.dragEnter(
        container.querySelector('.bestax-composer-box') as HTMLElement,
        { dataTransfer: dragging }
      );
      expect(root).toHaveClass('bestax-is-dragover');
    });

    it('marks an unavailable Send with the prefixed is-disabled', () => {
      render(
        <ConfigProvider classPrefix="bestax-">
          <Composer />
        </ConfigProvider>
      );
      expect(submitButton()).toHaveClass('bestax-is-disabled');
      expect(submitButton()).not.toHaveClass('is-disabled');
    });

    it('moves focus after a removal in a prefixed build too', async () => {
      render(
        <ConfigProvider classPrefix="bestax-">
          <Composer defaultFiles={[pdf('a.pdf'), pdf('b.pdf')]} />
        </ConfigProvider>
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Remove a.pdf' })
      );
      expect(
        screen.getByRole('button', { name: 'Remove b.pdf' })
      ).toHaveFocus();
    });
  });
});
