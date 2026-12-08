import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Delete,
  Progress,
  Span,
  StatusRegion,
  classNames,
  mergeBulmaStyles,
  prefixedClassNames,
  useBulmaClasses,
  useConfig,
  useFileSizeFormat,
  useIsHydrated,
  usePrefixedClassNames,
  type BulmaClassesProps,
  type validColors,
} from '@allxsmith/bestax-bulma';
import {
  fileAddress,
  fileKind,
  isImageType,
  pageOrigin,
} from '../internal/files';
import { pageAddress } from '../internal/markdown/urls';

/**
 * A file that isn't a `File` in the browser: one that's stored, such as a
 * message's file part from `useChat`, which FileCard takes as it is.
 */
export interface FileCardFile {
  /** Its file name, which the card shows and takes its kind from. */
  name?: string | undefined;
  /** Its size in bytes. */
  size?: number | undefined;
  /** Its media type, such as `application/pdf`. An `image/` type gets a thumbnail. */
  mediaType?: string | undefined;
  /**
   * Where it is: an `http` or `https` URL, a `blob:` or `data:` URL, or a
   * path rooted at your site (`/files/report.pdf`). The card links to it, and
   * loads it as the thumbnail of an image unless it's a plain `http` URL. Any
   * other address, such as a `javascript:` one or a path relative to the
   * page, gives no link and no thumbnail.
   */
  url?: string | undefined;
}

/**
 * The text FileCard adds, each with an English default. A key left out, a
 * string left empty or a function that returns an empty string keeps the
 * English.
 */
export interface FileCardLabels {
  /**
   * Names the remove button. It gets the file's name.
   * @defaultValue (name) => 'Remove ' + name
   */
  remove?: (name: string) => string;
  /**
   * Names the progress bar while the file uploads. It gets the file's name.
   * @defaultValue (name) => 'Uploading ' + name
   */
  uploading?: (name: string) => string;
  /**
   * What the card says when `error` is `true` rather than words of your own.
   * @defaultValue 'Upload failed'
   */
  failed?: string;
  /**
   * Read after the name of a link that opens in a new tab, and visually
   * hidden.
   * @defaultValue '(opens in a new tab)'
   */
  newTab?: string;
  /**
   * Read after the name of a link that downloads the file, and visually
   * hidden.
   * @defaultValue '(download)'
   */
  download?: string;
  /**
   * What the card calls a file that has no name.
   * @defaultValue 'File'
   */
  unnamed?: string;
}

/**
 * Props for the FileCard component. The helper props and the other attributes
 * land on the root, a `div`.
 */
export interface FileCardProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'color'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * The file: a `File` the user picked, dropped or pasted, or one that's
   * stored, with its name, size, media type and URL, such as a message's
   * file part. A `File` gets no link, and an image's thumbnail is read from
   * it in the browser, so the server's HTML has none.
   */
  file: File | FileCardFile;
  /**
   * Shows a remove button, named for the file ("Remove report.pdf"), which
   * calls this. The card doesn't move focus when it's removed: the list it's
   * in does, as the composer does, since a removed button takes focus with
   * it.
   */
  onRemove?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Called when the card is opened. With a link it's called first, and
   * `event.preventDefault()` keeps the link from being followed, such as to
   * show an image in a `Lightbox`. Without one, the file's name becomes a
   * button that calls it, while the file uploads or has an error too, so a
   * file the user attached can be looked at before it's sent.
   */
  onOpen?: (event: React.MouseEvent<HTMLElement>) => void;
  /**
   * Shows the file as uploading: a progress bar named for the file, and no
   * link yet.
   */
  isUploading?: boolean;
  /**
   * How much of the upload is done, from 0 to 100, while `isUploading` is
   * set. Left out, the bar is indeterminate.
   */
  progress?: number | undefined;
  /**
   * What went wrong, such as a failed upload, which the card shows in words
   * in place of its progress bar, with Bulma's danger color. It's announced
   * once when it arrives while the card is on screen, and again when its text
   * changes, if it's a string. `true` shows `labels.failed`. A card with an
   * error has no link.
   */
  error?: React.ReactNode;
  /**
   * Downloads the file rather than opening it: `true` saves it under its
   * name, a string under that name. It takes a path rooted at your site, or a
   * `blob:` or `data:` URL. A browser ignores it for a file on another site,
   * and the server can't tell whether an absolute URL is on the page's site,
   * so an absolute `http` or `https` URL opens the file whatever this says.
   * A `data:` URL always downloads, since a browser won't open one in a tab.
   */
  download?: boolean | string;
  /**
   * Where the link opens. A new tab, the default, adds visually hidden text
   * that says so. Every link gets `rel="noopener noreferrer"` either way.
   */
  linkTarget?: '_blank' | '_self';
  /**
   * Shows an image's thumbnail, read from its `File`, or loaded from its URL
   * when that's `https`, `blob:` or `data:` or a path rooted at your site. It
   * loads with no click, and its address can carry what a reply was tricked
   * into leaking, so turn it off for a file whose URL you didn't choose, such
   * as a file part in a model's reply.
   */
  showThumbnail?: boolean;
  /**
   * Describes the thumbnail. Left out, it's empty, since the file's name
   * beside it already names it.
   */
  alt?: string | undefined;
  /**
   * Drawn in place of the document icon for a file with no thumbnail, such
   * as an `Icon` for its kind, and `null` draws none. It's decoration, so
   * give it no name.
   */
  icon?: React.ReactNode;
  /** Translations for the text the card adds. */
  labels?: FileCardLabels;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

const noItems: { id: string }[] = [];

const isBlob = (file: File | FileCardFile): file is File =>
  typeof Blob !== 'undefined' && file instanceof Blob;

const hasValue = (node: React.ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

/** A page with its corner folded, in the text's color. */
const DocumentIcon = ({ className }: { className: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    width="1.5em"
    height="1.5em"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M6 2.75h8l4.25 4.25v14.25H6z" />
    <path d="M14 2.75V7h4.25" />
  </svg>
);

/**
 * The object URL of an image `File`, made in the browser once the card is on
 * screen and revoked when it leaves or the file changes.
 */
function useObjectUrl(file: Blob | null): string | undefined {
  const [made, setMade] = useState<{ file: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!file || typeof URL.createObjectURL !== 'function') return undefined;
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is made outside React, once the file is on screen
    setMade({ file, url });
    return () => {
      URL.revokeObjectURL(url);
      // A revoked URL loads nothing, so it's never rendered again, such as
      // when the thumbnail is turned off and on. The next run, if any, comes
      // after this and sets its own.
      setMade(null);
    };
  }, [file]);
  return made && made.file === file ? made.url : undefined;
}

/**
 * The `FileCard` component shows a file in a chat, with its name, kind and size, as an attachment in the composer or in a sent message.
 *
 * An image shows its thumbnail, and any other file a document icon. In the
 * composer it takes a remove button (`onRemove`), upload progress
 * (`isUploading`, `progress`) and an error in words (`error`). In a message,
 * a file with a URL is a link that opens or downloads it, and the whole card
 * takes the click. The size is written in the `LocaleProvider`'s locale, the
 * way Dropzone writes it.
 *
 * The URL is checked before it becomes a link or a thumbnail: only `http`,
 * `https`, `blob:` and `data:` URLs and paths rooted at your site are used,
 * as the browser's URL parser reads them, and a thumbnail doesn't load over
 * plain `http`.
 *
 * The card's look comes from the AI kit's stylesheet, so load
 * `@allxsmith/bestax-ai/bestax-ai.css` after bestax-bulma's.
 *
 * @function
 * @param {FileCardProps} props - Props for the FileCard component.
 * @returns {JSX.Element} The rendered card.
 *
 * @example
 * // In the composer: a file the user attached, still uploading.
 * <FileCard file={file} isUploading progress={40} onRemove={() => remove(file)} />
 *
 * @example
 * // In a message: a file part from useChat.
 * <FileCard file={part} />
 */
export const FileCard = forwardRef<HTMLDivElement, FileCardProps>(
  function FileCard(
    {
      file,
      onRemove,
      onOpen,
      isUploading = false,
      progress,
      error,
      download,
      linkTarget = '_blank',
      showThumbnail = true,
      alt,
      icon,
      labels,
      className,
      textColor,
      bgColor,
      style,
      ...props
    },
    ref
  ) {
    const local = isBlob(file);
    const rawName = file.name || undefined;
    const name = rawName ?? (labels?.unnamed || 'File');
    const mediaType = local ? file.type : file.mediaType;
    const url = local ? undefined : file.url;
    const size = file.size;
    const hasError = error === true || hasValue(error);
    const uploading = isUploading && !hasError;

    const formatSize = useFileSizeFormat();
    const kind = fileKind(rawName, mediaType);
    const sizeText =
      typeof size === 'number' && Number.isFinite(size) && size >= 0
        ? formatSize(size)
        : undefined;

    // The page's own origin, which a `<base>` on another site makes differ
    // from the base URL's, is read once the card has hydrated. The server has
    // none, so until then the card renders as the server did.
    const origin = useIsHydrated() ? pageOrigin() : undefined;
    // Parsed once per address: a `data:` URL can be megabytes long.
    const address = useMemo(
      () => (url ? fileAddress(url, pageAddress(), origin) : null),
      [url, origin]
    );

    const isImage = isImageType(mediaType);
    const objectUrl = useObjectUrl(
      local && showThumbnail && isImage ? file : null
    );
    // A thumbnail loads with no click, so not over plain `http` from another
    // site, which the network can read on its way.
    const thumbnail = local
      ? objectUrl
      : showThumbnail &&
          isImage &&
          address &&
          (address.isLocal || address.scheme === 'https')
        ? address.href
        : undefined;
    const [brokenThumbnail, setBrokenThumbnail] = useState<string>();
    const showsThumbnail = !!thumbnail && thumbnail !== brokenThumbnail;

    const id = useId();
    const metaId = `${id}-meta`;
    const errorId = `${id}-error`;
    const errorRef = useRef<HTMLDivElement>(null);

    // An error that arrives once the card is on screen is announced, and so
    // is one whose words change. One the card starts with, such as in a
    // conversation loaded again, isn't. An element is told apart only from
    // no error, since a new one each render would be announced each render.
    const errorKey = !hasError
      ? null
      : typeof error === 'string' || typeof error === 'number'
        ? `text:${error}`
        : error === true
          ? 'failed'
          : 'node';
    const [errorState, setErrorState] = useState({
      key: errorKey,
      count: 0,
      items: noItems,
    });
    if (errorState.key !== errorKey) {
      const count = errorState.count + (errorKey ? 1 : 0);
      setErrorState({
        key: errorKey,
        count,
        items: errorKey ? [{ id: `error-${count}` }] : noItems,
      });
    }
    const describeError = useCallback(() => {
      const text = errorRef.current?.textContent;
      return text ? `${name}: ${text}` : null;
    }, [name]);

    const { bulmaHelperClasses, bulmaHelperStyles, rest } = useBulmaClasses({
      color: textColor,
      backgroundColor: bgColor,
      ...props,
    });
    const rootClasses = usePrefixedClassNames('file-card', {
      'is-uploading': uploading,
      'is-danger': hasError,
    });
    const { classPrefix } = useConfig();
    const pcn = (...args: Parameters<typeof classNames>) =>
      prefixedClassNames(classPrefix, ...args);

    const linked = !!address && !uploading && !hasError;
    // A browser won't open a `data:` URL in a tab, so one always downloads,
    // and it ignores `download` on another site, so only an address on the
    // page's own site for certain takes it.
    const downloads =
      linked && (address.scheme === 'data' || (!!download && address.isLocal));
    const downloadName =
      typeof download === 'string' && download ? download : (rawName ?? '');
    const newTab = linkTarget === '_blank';
    const hint = downloads
      ? labels?.download || '(download)'
      : newTab
        ? labels?.newTab || '(opens in a new tab)'
        : undefined;
    const describedBy =
      [kind || sizeText ? metaId : '', hasError ? errorId : '']
        .filter(Boolean)
        .join(' ') || undefined;

    let nameElement: React.ReactElement;
    if (linked) {
      nameElement = (
        <a
          className={pcn('file-card-name')}
          href={address.href}
          // Written out for `_self` too, so a `<base target>` doesn't open it
          // in a new tab the hint didn't mention.
          target={linkTarget}
          rel="noopener noreferrer"
          download={downloads ? downloadName : undefined}
          aria-describedby={describedBy}
          onClick={onOpen}
        >
          {name}
          {hint && <Span visibility="sr-only"> {hint}</Span>}
        </a>
      );
    } else if (onOpen) {
      nameElement = (
        <button
          type="button"
          className={pcn('file-card-name')}
          aria-describedby={describedBy}
          onClick={onOpen}
        >
          {name}
        </button>
      );
    } else {
      nameElement = <span className={pcn('file-card-name')}>{name}</span>;
    }

    return (
      <div
        ref={ref}
        className={classNames(rootClasses, bulmaHelperClasses, className)}
        style={mergeBulmaStyles(bulmaHelperStyles, style)}
        {...rest}
      >
        <span className={pcn('file-card-preview')}>
          {showsThumbnail ? (
            <img
              className={pcn('file-card-thumbnail')}
              src={thumbnail}
              alt={alt ?? ''}
              referrerPolicy="no-referrer"
              decoding="async"
              loading="lazy"
              onError={() => setBrokenThumbnail(thumbnail)}
            />
          ) : icon !== undefined ? (
            icon
          ) : (
            <DocumentIcon className={pcn('file-card-icon')} />
          )}
        </span>
        <div className={pcn('file-card-body')}>
          {nameElement}
          {(kind || sizeText) && (
            <span id={metaId} className={pcn('file-card-meta')}>
              {kind}
              {/* The dot is decoration, and the spaces keep the two words
                  apart for a screen reader once it's left out. */}
              {kind && sizeText && (
                <>
                  {' '}
                  <span aria-hidden="true">·</span>{' '}
                </>
              )}
              {sizeText}
            </span>
          )}
          {uploading && (
            <Progress
              className={pcn('file-card-progress')}
              size="small"
              value={
                typeof progress === 'number' && Number.isFinite(progress)
                  ? Math.min(100, Math.max(0, progress))
                  : undefined
              }
              max={100}
              aria-label={labels?.uploading?.(name) || `Uploading ${name}`}
            />
          )}
          {hasError && (
            <div
              id={errorId}
              ref={errorRef}
              className={pcn('help', 'is-danger', 'file-card-error')}
            >
              {error === true ? labels?.failed || 'Upload failed' : error}
            </div>
          )}
        </div>
        {onRemove && (
          <Delete
            size="small"
            className={pcn('file-card-remove')}
            ariaLabel={labels?.remove?.(name) || `Remove ${name}`}
            onClick={onRemove}
          />
        )}
        <StatusRegion items={errorState.items} describe={describeError} />
      </div>
    );
  }
);

FileCard.displayName = 'FileCard';

export default FileCard;
