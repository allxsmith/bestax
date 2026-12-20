import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import {
  IconButton,
  StatusRegion,
  TextAreaBase,
  acceptsFile,
  classNames,
  filesFromTransfer,
  mergeBulmaStyles,
  prefixedClassNames,
  useBulmaClasses,
  useConfig,
  useControlled,
  useFieldsetDisabled,
  useFileSizeFormat,
  useMergedRef,
  useNumberFormat,
  usePrefixedClassNames,
  type BulmaClassesProps,
  type DropzoneRejection,
  type DropzoneRejectionCode,
  type validColors,
} from '@allxsmith/bestax-bulma';
import { FileCard, type FileCardProps } from './FileCard';

/** What the composer hands `onSubmit`: the message the user wrote. */
export interface ComposerSubmission {
  /**
   * The text as typed, line breaks and spaces included. It can be empty when
   * files are attached.
   */
  text: string;
  /** The files attached, in the order they were added. */
  files: File[];
}

/**
 * The text Composer adds, each with an English default. A key left out, a
 * string left empty or a function that returns an empty string keeps the
 * English.
 */
export interface ComposerLabels {
  /**
   * Names the text box. An `aria-label` or `aria-labelledby` you pass
   * names it instead, such as one that points at a visible label.
   * @defaultValue 'Message'
   */
  message?: string;
  /**
   * Names the submit button while it sends.
   * @defaultValue 'Send'
   */
  send?: string;
  /**
   * Names the submit button while it stops a reply.
   * @defaultValue 'Stop'
   */
  stop?: string;
  /**
   * Names the button that opens the file picker.
   * @defaultValue 'Attach files'
   */
  attach?: string;
  /**
   * Names the list of attached files.
   * @defaultValue 'Attachments'
   */
  attachments?: string;
  /**
   * Shown over the composer while files are dragged over it.
   * @defaultValue 'Drop files to attach'
   */
  drop?: string;
  /**
   * Announced when files are attached. It gets the files.
   * @defaultValue (files) => files.length === 1 ? files[0].name + ' attached' : files.length + ' files attached'
   */
  added?: (files: File[]) => string;
  /**
   * Announced when a file is removed. It gets the file.
   * @defaultValue (file) => file.name + ' removed'
   */
  removed?: (file: File) => string;
  /**
   * Shown and announced for a file that isn't attached, such as one over
   * `maxSize`. It gets the file and why.
   * @defaultValue the file's name and the reason, such as "photo.png: larger than 5 MB"
   */
  rejected?: (rejection: DropzoneRejection) => string;
}

/**
 * The FileCard props Composer passes to each attachment's card. The file and
 * the remove button are the composer's.
 */
export type ComposerFileCardProps = Omit<FileCardProps, 'file' | 'onRemove'>;

/**
 * Props for the Composer component.
 *
 * @helperProps Helper props go on the `.composer` root `<div>`, with `className` and `style`. The other attributes go on the `<textarea>`.
 * @extraProp {string} [placeholder] - Shown in the empty text box, such as "Ask anything". It doesn't name the box: `labels.message` does.
 * @extraProp {React.Ref<HTMLTextAreaElement>} [ref] - Forwarded to the `<textarea>`, so `ref.current.focus()` puts the cursor in it.
 */
export interface ComposerProps
  extends
    Omit<
      React.TextareaHTMLAttributes<HTMLTextAreaElement>,
      | 'value'
      | 'defaultValue'
      | 'onChange'
      | 'onSubmit'
      | 'color'
      | 'rows'
      | 'children'
    >,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes for the root. */
  className?: string | undefined;
  /** The text, to control it. Pair it with `onChange`. */
  value?: string | undefined;
  /** The text to start with, when the composer holds it. */
  defaultValue?: string | undefined;
  /**
   * Called with the new text each time it changes: as the user types, and
   * with an empty string once a message is sent.
   */
  onChange?: ((value: string) => void) | undefined;
  /** The attached files, to control them. Pair it with `onFilesChange`. */
  files?: File[] | undefined;
  /** The files to start with, when the composer holds them. */
  defaultFiles?: File[] | undefined;
  /**
   * Called with the whole list each time a file is attached or removed, and
   * with an empty list once a message is sent.
   */
  onFilesChange?: ((files: File[]) => void) | undefined;
  /**
   * Called when the user sends, with Enter or the Send button, with the text
   * and the files, and the key or click that sent them. `useChat`'s `send`
   * takes it as it is. Then the composer empties itself, through `onChange`
   * and `onFilesChange` when you hold them; call `event.preventDefault()` to
   * keep what was written, such as when the app can't send it yet. A message
   * with no text and no files isn't sent, and nor is one written while
   * `isStreaming` is set.
   *
   * The draft is gone once this returns, so a send that's refused after it,
   * such as `useChat` refusing a file its adapter can't carry, loses it. Give
   * the composer the same limits, the adapter's `accept` list joined with
   * commas, and `maxSize` when there's no `upload`, so it refuses that file
   * itself while the draft is still in the box.
   */
  onSubmit?:
    | ((
        submission: ComposerSubmission,
        event:
          | React.MouseEvent<HTMLButtonElement>
          | React.KeyboardEvent<HTMLTextAreaElement>
      ) => void)
    | undefined;
  /**
   * Set while a reply is on its way, from the moment it's sent until it
   * ends: with `useChat`, while `status` is `submitted` or `streaming`. The
   * submit button becomes Stop, which calls `onStop`, and Enter sends
   * nothing, so a message typed meanwhile waits. Without `onStop` the button
   * stays Send and sends nothing until it's cleared.
   */
  isStreaming?: boolean;
  /** Stops the reply, from the Stop button: `useChat`'s `stop`. */
  onStop?: (() => void) | undefined;
  /**
   * The key that sends. `enter` sends on Enter, and Shift+Enter adds a
   * line. `mod+enter` sends on Ctrl+Enter, or ⌘+Enter on a Mac, and Enter
   * adds a line, which suits longer messages and a phone's keyboard. Either
   * way Ctrl or ⌘ with Enter sends, and Enter that ends a word typed with an
   * input method, such as for Japanese or Chinese, only ends the word.
   * @defaultValue 'enter'
   */
  submitKey?: 'enter' | 'mod+enter';
  /**
   * The fewest lines the text box shows. It grows with the text from here,
   * on bestax-bulma's `TextArea` autosize.
   * @defaultValue 1
   */
  minRows?: number;
  /**
   * The most lines the text box grows to before it scrolls.
   * @defaultValue 8
   */
  maxRows?: number;
  /**
   * Shown in the row under the text box, between the file button and the
   * submit button: tool toggles, a model menu, a count of what's left. It's
   * yours, so give each control a name.
   */
  toolbar?: React.ReactNode;
  /**
   * Takes files: a button that opens the file picker, a paste that carries
   * files, and files dropped anywhere on the composer. A paste that also
   * carries text pastes the text and attaches nothing, since a spreadsheet
   * or a document puts a picture of what was copied beside its text, unless
   * the text is only the files' names, as a file manager writes it. Turn it
   * off for a chat that takes no files.
   * @defaultValue true
   */
  allowFiles?: boolean;
  /**
   * The kinds of file it takes, as an `<input>`'s `accept` writes them
   * (`.pdf`, `image/*`, `application/pdf`). The picker offers them, and
   * every pick, paste and drop is checked against them, since a browser
   * checks no dropped file. It goes by a file's name and type, not its
   * contents. An adapter's `accept` list, joined with commas, keeps the
   * composer to what your chat can send.
   */
  accept?: string | undefined;
  /**
   * The largest file it takes, in bytes. A bigger one is refused with
   * `file-too-large`.
   */
  maxSize?: number | undefined;
  /**
   * How many files it holds at most. A drop that would go over attaches
   * files up to the limit and refuses the rest with `too-many-files`.
   */
  maxFiles?: number | undefined;
  /** Called with the files a pick, paste or drop refused, and why. */
  onReject?: ((rejections: DropzoneRejection[]) => void) | undefined;
  /**
   * Props for each attachment's `FileCard`, or a function of the file that
   * returns them, such as `isUploading` and `progress` for an upload that
   * starts as soon as the file is attached, or `labels` in your language.
   */
  fileCardProps?:
    ComposerFileCardProps | ((file: File) => ComposerFileCardProps) | undefined;
  /** Translations for the text the composer adds. */
  labels?: ComposerLabels;
  /**
   * Disables the text box and the buttons, dims the box, hides the remove
   * buttons and takes no files. A disabled `Fieldset` around it does the
   * same, unless `disabled` is set: then the prop wins, `false` included,
   * though the browser still disables the text box and the buttons in a
   * disabled fieldset. A plain `<fieldset disabled>`, with no bestax
   * `Fieldset`, disables those too, and the composer then takes no files,
   * but it doesn't dim the box or hide the remove buttons, so use bestax's
   * `Fieldset`, or pass `disabled`, for the whole disabled look.
   */
  disabled?: boolean | undefined;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

/** A file on its way in, and whether it's really a folder. */
interface Incoming {
  file: File;
  isFolder: boolean;
}

/** A refusal, with whether the file was a folder, which its message says. */
interface Refusal extends DropzoneRejection {
  isFolder: boolean;
}

/** A removal that hasn't left the list yet. */
interface Removal {
  file: File;
  /**
   * The files after it and before it, nearest first, as they were at the
   * click: the first still in the list when it goes is its neighbour.
   */
  neighbours: File[];
  /** What the user focused or pressed after the click, if anything. */
  movedTo: Node | null;
  /** The document it watches for that, and what it calls. */
  doc: Document;
  moveOn: (event: Event) => void;
}

/** Stops a removal watching for the user to move on. */
const stopWatching = (removal: Removal | null) => {
  removal?.doc.removeEventListener('focusin', removal.moveOn, true);
  removal?.doc.removeEventListener('pointerdown', removal.moveOn, true);
};

/** Something the status region says, with an id that's new each time. */
interface Announcement {
  id: string;
  text: string;
}

const noRefusals: Refusal[] = [];
const noAnnouncements: Announcement[] = [];

const describeAnnouncement = (announcement: Announcement) => announcement.text;

/** Whether a drag or a clipboard carries files. */
const carriesFiles = (
  data: DataTransfer | null | undefined
): data is DataTransfer => !!data && Array.from(data.types).includes('Files');

/**
 * The file a line of pasted text names, as a file manager writes it: a name,
 * a path, or a `file://` URL.
 */
const namedFile = (line: string): string => {
  let path = line;
  if (/^file:\/\//i.test(path)) {
    path = path.slice('file://'.length);
    try {
      path = decodeURIComponent(path);
    } catch {
      // Not percent-encoded after all: it's read as it is.
    }
  }
  return path.slice(
    Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1
  );
};

/** The same file: one object, or one picked again with the same details. */
const sameFile = (a: File, b: File): boolean =>
  a === b ||
  (a.name === b.name && a.size === b.size && a.lastModified === b.lastModified);

/** The glyphs, in the text's color, as decoration: each button is named. */
const glyph = (children: React.ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    width="1.25em"
    height="1.25em"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

/** A paper clip. */
const attachGlyph = glyph(
  <path d="M19.5 11.25 12 18.75a4.6 4.6 0 0 1-6.5-6.5l7.75-7.75a3 3 0 0 1 4.25 4.25l-7.6 7.6a1.4 1.4 0 0 1-2-2L15 7.25" />
);

/** An arrow pointing up. */
const sendGlyph = glyph(<path d="M12 19.5v-15M5.75 10.75 12 4.5l6.25 6.25" />);

/** A filled square. */
const stopGlyph = glyph(
  <rect
    x="6.5"
    y="6.5"
    width="11"
    height="11"
    rx="1.5"
    fill="currentColor"
    stroke="none"
  />
);

/**
 * The `Composer` component is the box where someone writes a message to a model and sends it, with the files they attach.
 *
 * It's built on bestax-bulma's `TextArea` autosize, so it starts at one line
 * and grows with the text, up to `maxRows`. Enter sends and Shift+Enter adds
 * a line, or `submitKey="mod+enter"` sends on Ctrl or ⌘ with Enter. Its one
 * submit button is named Send, and Stop while `isStreaming` is set. Files
 * come from its file button, a paste or a drop anywhere on it, each checked
 * against `accept`, `maxSize` and `maxFiles` and shown as a `FileCard` with a
 * remove button. `toolbar` fills the row beside the buttons.
 *
 * `onSubmit` gets the text and the files, which is what `useChat`'s `send`
 * takes, so the two work together without either needing the other.
 *
 * It isn't a form: its buttons never submit one, so it can sit inside a form
 * of yours, and a button in `toolbar` doesn't send the message.
 *
 * Its look comes from the AI kit's stylesheet, so load
 * `@allxsmith/bestax-ai/bestax-ai.css` after bestax-bulma's.
 *
 * @function
 * @param {ComposerProps} props - Props for the Composer component.
 * @returns {JSX.Element} The rendered composer.
 *
 * @example
 * const { status, send, stop } = useChat({ adapter });
 *
 * <Composer
 *   placeholder="Ask anything"
 *   onSubmit={send}
 *   isStreaming={status === 'submitted' || status === 'streaming'}
 *   onStop={stop}
 * />
 */
export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(
  function Composer(
    {
      value,
      defaultValue,
      onChange,
      files: filesProp,
      defaultFiles,
      onFilesChange,
      onSubmit,
      isStreaming = false,
      onStop,
      submitKey = 'enter',
      minRows = 1,
      maxRows = 8,
      toolbar,
      allowFiles = true,
      accept,
      maxSize,
      maxFiles,
      onReject,
      fileCardProps,
      labels,
      disabled: disabledProp,
      className,
      style,
      textColor,
      bgColor,
      onKeyDown,
      onPaste,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref
  ) {
    // The prop, else a disabled `Fieldset` around the composer, for what the
    // browser doesn't reach: the box's dimmed look, whether it can send, and
    // the remove buttons.
    const disabled = useFieldsetDisabled(disabledProp);
    const [text, setOwnText] = useControlled(value, defaultValue ?? '');
    const [files, setOwnFiles] = useControlled(filesProp, defaultFiles ?? []);
    const [refusals, setRefusals] = useState<Refusal[]>(noRefusals);
    const [announcements, setAnnouncements] =
      useState<Announcement[]>(noAnnouncements);
    const [dragging, setDragging] = useState(false);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const setTextareaRef = useMergedRef(textareaRef, ref);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    // How deep the drag is in the composer's elements: each one it enters
    // and leaves fires its own events.
    const dragDepthRef = useRef(0);
    // The attachment a removal took out, where it was, and whether the user
    // has moved on since: once it's gone from the list, its neighbour takes
    // focus, unless they have.
    const removedRef = useRef<Removal | null>(null);
    const forgetRemoval = () => {
      stopWatching(removedRef.current);
      removedRef.current = null;
    };
    const announcedRef = useRef(0);

    const formatSize = useFileSizeFormat();
    const formatNumber = useNumberFormat();
    const { classPrefix } = useConfig();
    const pcn = (...args: Parameters<typeof classNames>) =>
      prefixedClassNames(classPrefix, ...args);

    const setText = (next: string) => {
      setOwnText(next);
      onChange?.(next);
    };
    const setFiles = (next: File[]) => {
      setOwnFiles(next);
      onFilesChange?.(next);
    };

    // A disabled `<fieldset>` the hook doesn't count, a plain one or a
    // `Fieldset` that `disabled={false}` overrides, still disables the
    // controls, so a drop or a paste asks the text box.
    const isDisabled = () =>
      disabled || !!textareaRef.current?.matches(':disabled');
    const takesFiles = () => allowFiles && !isDisabled();

    const stopping = isStreaming && !!onStop;
    const canSend =
      !disabled && !isStreaming && (text.trim() !== '' || files.length > 0);

    const announce = (texts: string[]) => {
      if (texts.length === 0) return;
      const batch = ++announcedRef.current;
      setAnnouncements(
        texts.map((said, i) => ({ id: `${batch}-${i}`, text: said }))
      );
    };

    const messageFor = ({ file, code, isFolder }: Refusal): string => {
      const own = labels?.rejected?.({ file, code });
      if (own) return own;
      if (code === 'file-too-large') {
        return `${file.name}: larger than ${formatSize(maxSize as number)}`;
      }
      if (code === 'too-many-files') {
        return `${file.name}: only ${
          maxFiles === 1
            ? 'one file'
            : `${formatNumber(maxFiles as number)} files`
        }`;
      }
      return isFolder
        ? `${file.name}: folders can't be attached`
        : `${file.name}: this kind of file can't be attached`;
    };

    /** Checks the files a pick, paste or drop brings, and attaches those that pass. */
    const take = (incoming: Incoming[]) => {
      forgetRemoval();
      const room = (maxFiles ?? Infinity) - files.length;
      const added: File[] = [];
      const refused: Refusal[] = [];
      for (const { file, isFolder } of incoming) {
        const code: DropzoneRejectionCode | null =
          isFolder || !acceptsFile(accept, file)
            ? 'file-invalid-type'
            : maxSize !== undefined && file.size > maxSize
              ? 'file-too-large'
              : null;
        if (code) {
          refused.push({ file, code, isFolder });
        } else if ([...files, ...added].some(held => sameFile(held, file))) {
          // Already attached: nothing to add, and nothing wrong.
        } else if (added.length >= room) {
          refused.push({ file, code: 'too-many-files', isFolder });
        } else {
          added.push(file);
        }
      }
      setRefusals(refused.length > 0 ? refused : noRefusals);
      if (refused.length > 0) {
        onReject?.(refused.map(({ file, code }) => ({ file, code })));
      }
      if (added.length > 0) setFiles([...files, ...added]);
      const addedText =
        added.length === 0
          ? []
          : [
              labels?.added?.(added) ||
                (added.length === 1
                  ? `${added[0].name} attached`
                  : `${formatNumber(added.length)} files attached`),
            ];
      announce([...addedText, ...refused.map(messageFor)]);
    };

    const remove = (index: number) => {
      const file = files[index];
      forgetRemoval();
      // An app holding `files` may drop the file a while after the click. It
      // notes what the user focuses or presses meanwhile, even text that
      // takes no focus, and leaves focus there if it's still in the page when
      // the file goes. Both events are composed, so it sees them in a shadow
      // root too, as the element they started on.
      const removal: Removal = {
        file,
        neighbours: [
          ...files.slice(index + 1),
          ...files.slice(0, index).reverse(),
        ],
        movedTo: null,
        doc: (textareaRef.current as HTMLTextAreaElement).ownerDocument,
        moveOn: event => {
          removal.movedTo = event.composedPath()[0] as Node;
        },
      };
      removal.doc.addEventListener('focusin', removal.moveOn, true);
      removal.doc.addEventListener('pointerdown', removal.moveOn, true);
      removedRef.current = removal;
      // A refusal may be about room the removal has just made.
      setRefusals(noRefusals);
      setFiles(files.filter((_, i) => i !== index));
      announce([labels?.removed?.(file) || `${file.name} removed`]);
    };

    // After a removal, focus goes to the remove button that took the
    // removed one's place, else the one before, else the text box: the
    // button that had it has gone. It waits for the file to leave the list,
    // which an app holding `files` may do a while after the click.
    useEffect(() => {
      const removed = removedRef.current;
      if (!removed || files.includes(removed.file)) return;
      forgetRemoval();
      // Where the user went is theirs while it's still in the page, such as
      // text they clicked. What has gone since, such as a confirm dialog the
      // app showed for the removal, took focus with it, as the card did.
      if (removed.movedTo?.isConnected) return;
      const buttons =
        listRef.current?.querySelectorAll<HTMLButtonElement>(
          `.${prefixedClassNames(classPrefix, 'file-card-remove')}`
        ) ?? [];
      // The nearest file still in the list, after it and then before it,
      // which a removal still waiting may not have left yet.
      const neighbour = removed.neighbours.find(held => files.includes(held));
      const next = neighbour ? buttons[files.indexOf(neighbour)] : undefined;
      (next ?? textareaRef.current)?.focus();
    }, [files, classPrefix]);

    // A removal still waiting stops watching when the composer goes.
    useEffect(() => () => stopWatching(removedRef.current), []);

    /**
     * Sends the draft, from Enter or the Send button, and empties the
     * composer unless `onSubmit` kept it.
     */
    const send = (
      event:
        | React.MouseEvent<HTMLButtonElement>
        | React.KeyboardEvent<HTMLTextAreaElement>
    ) => {
      if (!canSend) return;
      forgetRemoval();
      onSubmit?.({ text, files: files.slice() }, event);
      // A key the browser won't let be cancelled still records the call.
      if (event.isDefaultPrevented() || event.nativeEvent.defaultPrevented) {
        return;
      }
      setText('');
      if (files.length > 0) setFiles([]);
      setRefusals(noRefusals);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        event.key !== 'Enter' ||
        event.shiftKey ||
        event.altKey ||
        // Enter that ends a word typed with an input method. Safari reports
        // it after the composition has ended, by its key code.
        event.nativeEvent.isComposing ||
        event.keyCode === 229
      ) {
        return;
      }
      const mod = event.ctrlKey || event.metaKey;
      if (submitKey === 'mod+enter' && !mod) return;
      // With nothing to send, or a reply still on its way, it does nothing,
      // and in no case adds a line. `send` reads the key before this
      // cancels it, so `onSubmit` can keep the draft by cancelling it first.
      send(event);
      event.preventDefault();
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
      onPaste?.(event);
      if (event.defaultPrevented || !takesFiles()) return;
      const incoming = filesFromTransfer(event.clipboardData);
      if (incoming.length === 0) return;
      // Text beside the files is what was copied, with a picture of it from
      // a spreadsheet or a document, unless it only names the files.
      const names = incoming.map(({ file }) => file.name);
      const pasted = event.clipboardData
        .getData('text/plain')
        .split(/\r\n|\r|\n/)
        .map(line => line.trim())
        .filter(Boolean);
      if (pasted.some(line => !names.includes(namedFile(line)))) return;
      event.preventDefault();
      take(incoming);
    };

    const handlePick = (event: React.ChangeEvent<HTMLInputElement>) => {
      const picked = Array.from(event.target.files as FileList);
      // Emptied, so picking the same file again is a change too.
      event.target.value = '';
      if (picked.length > 0) {
        take(picked.map(file => ({ file, isFolder: false })));
      }
    };

    // While files are dragged over the composer it's the drop target: the
    // drag is cancelled, which keeps the browser from opening a dropped file
    // in the tab. Disabled, it refuses the drop the same way.
    const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
      if (!carriesFiles(event.dataTransfer)) return;
      event.preventDefault();
      if (!takesFiles()) return;
      dragDepthRef.current += 1;
      setDragging(true);
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
      if (!carriesFiles(event.dataTransfer)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = takesFiles() ? 'copy' : 'none';
    };

    const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
      if (!carriesFiles(event.dataTransfer)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDragging(false);
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
      if (!carriesFiles(event.dataTransfer)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setDragging(false);
      if (takesFiles()) take(filesFromTransfer(event.dataTransfer));
    };

    const id = useId();
    const refusalsId = `${id}-refusals`;
    const describedBy =
      [ariaDescribedBy, refusals.length > 0 ? refusalsId : '']
        .filter(Boolean)
        .join(' ') || undefined;

    const { bulmaHelperClasses, bulmaHelperStyles, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });
    const rootClasses = usePrefixedClassNames('composer', {
      'is-dragover': dragging,
      'is-disabled': disabled,
    });

    // Each attachment's key, from the file's details, which the list keeps
    // unique.
    const seen = new Map<string, number>();
    const keyOf = (file: File) => {
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      const count = seen.get(key) ?? 0;
      seen.set(key, count + 1);
      return count === 0 ? key : `${key}:${count}`;
    };

    const sendLabel = labels?.send || 'Send';
    const stopLabel = labels?.stop || 'Stop';

    return (
      <div
        className={classNames(rootClasses, bulmaHelperClasses, className)}
        style={mergeBulmaStyles(bulmaHelperStyles, style)}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className={pcn('composer-box')}>
          {files.length > 0 && (
            // Bulma's reset hides a `<ul>`'s bullets, and WebKit stops
            // treating a `<ul>` with hidden markers as a list unless the role
            // is written out, so VoiceOver would read the files with no count.
            <ul
              ref={listRef}
              className={pcn('composer-attachments')}
              role="list"
              aria-label={labels?.attachments || 'Attachments'}
            >
              {files.map((file, index) => {
                const cardProps =
                  typeof fileCardProps === 'function'
                    ? fileCardProps(file)
                    : fileCardProps;
                return (
                  <li key={keyOf(file)} className={pcn('composer-attachment')}>
                    <FileCard
                      {...cardProps}
                      file={file}
                      onRemove={disabled ? undefined : () => remove(index)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
          <TextAreaBase
            {...rest}
            ref={setTextareaRef}
            className={pcn('composer-input')}
            hasAutoSize
            minRows={minRows}
            maxRows={maxRows}
            value={text}
            disabled={disabled}
            enterKeyHint={submitKey === 'enter' ? 'send' : undefined}
            aria-label={
              ariaLabel ||
              (ariaLabelledBy ? undefined : labels?.message || 'Message')
            }
            aria-labelledby={ariaLabelledBy}
            aria-describedby={describedBy}
            onChange={event => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
          />
          <div className={pcn('composer-footer')}>
            {allowFiles && (
              <>
                <IconButton
                  className={pcn('composer-attach')}
                  icon={attachGlyph}
                  aria-label={labels?.attach || 'Attach files'}
                  isDisabled={disabled}
                  onClick={() => inputRef.current?.click()}
                />
                <input
                  ref={inputRef}
                  className={pcn('composer-file-input')}
                  type="file"
                  hidden
                  tabIndex={-1}
                  multiple={maxFiles !== 1}
                  accept={accept}
                  disabled={disabled}
                  onChange={handlePick}
                />
              </>
            )}
            {toolbar !== undefined && toolbar !== null && toolbar !== false && (
              <div className={pcn('composer-toolbar')}>{toolbar}</div>
            )}
            <IconButton
              className={pcn('composer-submit', {
                'is-disabled': !stopping && !canSend,
              })}
              color="primary"
              isRounded
              icon={stopping ? stopGlyph : sendGlyph}
              aria-label={stopping ? stopLabel : sendLabel}
              // Unavailable rather than disabled, so a button that had
              // focus as it changed keeps it: once a message is sent, the
              // text box is empty and Stop turns back into Send.
              aria-disabled={!stopping && !canSend ? true : undefined}
              isDisabled={disabled}
              onClick={event => (stopping ? onStop?.() : send(event))}
            />
          </div>
          <div className={pcn('composer-drop')} aria-hidden="true">
            {labels?.drop || 'Drop files to attach'}
          </div>
        </div>
        {refusals.length > 0 && (
          <div id={refusalsId} className={pcn('composer-rejections')}>
            {refusals.map((refusal, index) => (
              <p key={index} className={pcn('help', 'is-danger')}>
                {messageFor(refusal)}
              </p>
            ))}
          </div>
        )}
        <StatusRegion items={announcements} describe={describeAnnouncement} />
      </div>
    );
  }
);

Composer.displayName = 'Composer';

export default Composer;
