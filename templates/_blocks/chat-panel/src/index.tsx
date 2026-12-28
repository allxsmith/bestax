/**
 * A chat app's side panel for what a reply made: the code it changed, with
 * each version's changes against the one before, a live preview of a
 * component it drafted, and the files it touched. Beside the page it's an
 * AppFrame aside; on a phone it slides over the whole screen. It renders
 * only what it's given: code as text, and in the preview only components the
 * app has built and registered by name, never what a model wrote.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './chat-panel.css';
import {
  Component,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import {
  AppFrame,
  Block,
  Button,
  CodeBlock,
  CopyButton,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Menu,
  Popover,
  ScrollArea,
  SegmentedControl,
  Sidebar,
  Span,
  Strong,
  Tabs,
  Tag,
  TreeView,
  useAppFrame,
  useControlled,
} from '@allxsmith/bestax-bulma';
import { saveFile } from '../file-save';
import { focusIfLost } from '../lost-focus';
import {
  diffCounts,
  diffCountsCached,
  diffLinesCached,
  unifiedPatch,
} from './diff.ts';

export { diffCounts, diffLines, unifiedPatch, type DiffLine } from './diff.ts';

/** A file a chat wrote, with each version of it. */
export interface PanelFile {
  /** Its path in the project, `src/orders/groupByDay.ts`. */
  path: string;
  /** Its language, for the highlighter and the label, `ts`. */
  language?: string;
  /**
   * Its versions, oldest first: the file before the chat changed it, unless
   * the chat made it (`isNew`), then each version the chat wrote.
   */
  versions: string[];
  /** The chat made the file, so its first version is the chat's own. */
  isNew?: boolean;
  /** When each version was written, as the pager says it, `10:42 AM`. */
  times?: string[];
  /**
   * The name of the component that previews it, in `previews`: a component
   * the app built, never one made from what a model wrote.
   */
  preview?: string;
}

/** The panel's views. */
export type PanelTab = 'code' | 'preview' | 'files';

/** The words the panel draws, each with its English default. */
export interface ChatPanelLabels {
  panel?: string;
  code?: string;
  preview?: string;
  files?: string;
  changes?: string;
  wholeFile?: string;
  back?: string;
  close?: string;
  download?: string;
  copyPatch?: string;
  downloadPatch?: string;
  copyCode?: string;
  wide?: string;
  narrow?: string;
  reload?: string;
  noPreview?: string;
  noPreviewText?: string;
  original?: string;
  sandboxed?: string;
  copyFile?: string;
  earlier?: string;
  later?: string;
  /** The pager's words, `Version 2 of 2`. */
  version?: (n: number, of: number) => string;
  show?: string;
  previewWidth?: string;
  linesAdded?: (count: number) => string;
  linesRemoved?: (count: number) => string;
  newFile?: string;
  /** A code view's name for a screen reader. */
  codeName?: (file: string, version: number, changes: boolean) => string;
  previewFailed?: string;
}

const LABELS: Required<ChatPanelLabels> = {
  panel: 'Side panel',
  code: 'Code',
  preview: 'Preview',
  files: 'Files',
  changes: 'Changes',
  wholeFile: 'Whole file',
  back: 'Back to the chat',
  close: 'Close the side panel',
  download: 'Download the file',
  copyPatch: 'Copy patch',
  downloadPatch: 'Download',
  copyCode: 'Copy code',
  wide: 'Wide',
  narrow: 'Narrow',
  reload: 'Reload the preview',
  noPreview: 'Nothing to preview',
  noPreviewText: 'This file has no preview. Its code is in the Code tab.',
  original: 'The file as it was before this chat changed it.',
  sandboxed: 'Renders the app’s own component',
  copyFile: 'Copy the file',
  earlier: 'Earlier version',
  later: 'Later version',
  version: (n, of) => `Version ${n} of ${of}`,
  show: 'Show',
  previewWidth: 'Preview width',
  linesAdded: count => `${count} lines added`,
  linesRemoved: count => `${count} lines removed`,
  newFile: 'New',
  codeName: (file, version, changes) =>
    `${file}, version ${version}${changes ? ', changes' : ''}`,
  previewFailed: 'The preview failed. Reload to try it again.',
};

export interface ChatPanelProps {
  /** Whether the panel shows. */
  open: boolean;
  /** Called by the close and back buttons, and by Escape on a phone. */
  onClose: () => void;
  /** The files the chat wrote. */
  files: PanelFile[];
  /** The file shown, by path, when you hold it. */
  file?: string;
  /** The file shown first, when the panel holds it. @defaultValue the first */
  defaultFile?: string;
  onFileChange?: (path: string) => void;
  /** The view shown, when you hold it. */
  tab?: PanelTab;
  /** The view shown first, when the panel holds it. @defaultValue 'code' */
  defaultTab?: PanelTab;
  onTabChange?: (tab: PanelTab) => void;
  /**
   * The components the Preview tab can show, by the name a file's `preview`
   * gives: components the app built and imports, such as a demo of a card.
   */
  previews?: Record<string, ComponentType>;
  /**
   * Its width beside the page.
   * @defaultValue 'min(42rem, 52vw)'
   */
  width?: string;
  labels?: ChatPanelLabels;
}

const TABS: PanelTab[] = ['code', 'preview', 'files'];

const fileName = (path: string) => path.split('/').pop() ?? path;

/** Whether an event came from the tree's selected leaf: the open file. */
function isOpenFile(target: EventTarget) {
  const item =
    target instanceof Element ? target.closest('[role="treeitem"]') : null;
  return (
    item?.getAttribute('aria-selected') === 'true' &&
    !item.hasAttribute('aria-expanded')
  );
}

/** The tree of the files' folders, for the Files tab. */
interface Folder {
  folders: Map<string, Folder>;
  files: PanelFile[];
}
function treeOf(files: PanelFile[]): Folder {
  const root: Folder = { folders: new Map(), files: [] };
  for (const file of files) {
    let at = root;
    for (const part of file.path.split('/').slice(0, -1)) {
      if (!at.folders.has(part))
        at.folders.set(part, { folders: new Map(), files: [] });
      at = at.folders.get(part)!;
    }
    at.files.push(file);
  }
  return root;
}

function Counts({
  added,
  removed,
  labels,
}: {
  added: number;
  removed: number;
  labels: Required<ChatPanelLabels>;
}) {
  return (
    <>
      <Tag color="success" isLight mb="0">
        <span aria-hidden="true">+{added}</span>
        <Span visibility="sr-only">{labels.linesAdded(added)}</Span>
      </Tag>
      {removed > 0 && (
        <Tag color="danger" isLight mb="0">
          <span aria-hidden="true">−{removed}</span>
          <Span visibility="sr-only">{labels.linesRemoved(removed)}</Span>
        </Tag>
      )}
    </>
  );
}

/**
 * Keeps a preview that throws inside its own view: the rest of the app
 * carries on, and Reload, which remounts it, tries again.
 */
class PreviewBoundary extends Component<
  { message: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('A preview failed to render', error, info.componentStack);
  }
  render() {
    return this.state.failed ? (
      <EmptyState
        icon={<Icon name="triangle-exclamation" />}
        title={this.props.message}
        titleAs="h3"
        color="danger"
        py="6"
      />
    ) : (
      this.props.children
    );
  }
}

/** The view a file's version is shown in, before and after. */
function versionPair(file: PanelFile, index: number) {
  const after = file.versions[index] ?? '';
  const before =
    index > 0 ? file.versions[index - 1] : file.isNew ? '' : undefined;
  return { before, after };
}

/** The panel's content, the same beside the page and over it. */
function PanelBody({
  files,
  path,
  setPath,
  tab,
  setTab,
  previews,
  onClose,
  overPage,
  labels,
}: {
  files: PanelFile[];
  path: string;
  setPath: (path: string) => void;
  tab: PanelTab;
  setTab: (tab: PanelTab) => void;
  previews: Record<string, ComponentType>;
  onClose: () => void;
  overPage: boolean;
  labels: Required<ChatPanelLabels>;
}) {
  const file = files.find(f => f.path === path) ?? files[0];
  const last = Math.max(0, (file?.versions.length ?? 1) - 1);
  const [versionOf, setVersionOf] = useState<Record<string, number>>({});
  // Own keys only: a file at a path such as `constructor` would otherwise
  // read an object's built-in.
  const stored =
    file && Object.hasOwn(versionOf, file.path) ? versionOf[file.path] : last;
  const version = Math.min(stored, last);
  const [view, setView] = useState<'changes' | 'file'>('changes');
  const [narrow, setNarrow] = useState(false);
  const [reloads, setReloads] = useState(0);

  const pair = file ? versionPair(file, version) : undefined;
  const before = pair?.before;
  const after = pair?.after ?? '';
  // The listing is cached by its two versions, and the patch is built from
  // it, so a render beside a streaming reply diffs nothing again.
  const listing =
    before !== undefined ? diffLinesCached(before, after) : undefined;
  const patch =
    file && before !== undefined && listing
      ? unifiedPatch(
          file.path,
          before,
          after,
          file.isNew && version === 0,
          listing
        )
      : '';
  const Preview =
    file?.preview && Object.hasOwn(previews, file.preview)
      ? previews[file.preview]
      : undefined;

  const filePicker =
    file &&
    (files.length > 1 ? (
      <Popover
        ariaLabel={labels.files}
        trigger={
          <Button size="small" color="ghost" px="1">
            <Icon name="file-code" textColor="grey" />
            <Span textColor="grey">
              {file.path.slice(0, -fileName(file.path).length)}
            </Span>
            <Strong>{fileName(file.path)}</Strong>
            <Icon name="chevron-down" size="small" />
          </Button>
        }
      >
        <Popover.Body>
          <Menu>
            <Menu.List>
              {files.map(f => (
                <Menu.Item
                  key={f.path}
                  as="button"
                  icon={<Icon name="file-code" />}
                  active={f.path === file.path}
                  onClick={() => setPath(f.path)}
                >
                  {f.path}
                </Menu.Item>
              ))}
            </Menu.List>
          </Menu>
        </Popover.Body>
      </Popover>
    ) : (
      <Span display="inline-flex" alignItems="center" gap={2} textSize="7">
        <Icon name="file-code" textColor="grey" />
        <Span textColor="grey">
          {file.path.slice(0, -fileName(file.path).length)}
          <Strong>{fileName(file.path)}</Strong>
        </Span>
      </Span>
    ));

  const pager = file && (
    <Flex alignItems="center" gap="2">
      <IconButton
        icon={<Icon name="chevron-left" />}
        aria-label={labels.earlier}
        size="small"
        isDisabled={version === 0}
        onClick={() =>
          setVersionOf(v => ({ ...v, [file.path]: Math.max(0, version - 1) }))
        }
      />
      <Span textSize="7" textColor="grey" style={{ whiteSpace: 'nowrap' }}>
        <Strong>{labels.version(version + 1, file.versions.length)}</Strong>
        {file.times?.[version] && (
          <Span displayMobile="none"> · {file.times[version]}</Span>
        )}
      </Span>
      <IconButton
        icon={<Icon name="chevron-right" />}
        aria-label={labels.later}
        size="small"
        isDisabled={version === last}
        onClick={() =>
          setVersionOf(v => ({
            ...v,
            [file.path]: Math.min(last, version + 1),
          }))
        }
      />
    </Flex>
  );

  // Opening a file from Files hides the tree, and the focus with it, so
  // focus goes to the Code tab, where Tab carries on in the panel.
  const treeRef = useRef<HTMLUListElement>(null);
  const showCode = () => {
    const root = treeRef.current?.closest('.chat-panel');
    setTab('code');
    requestAnimationFrame(() =>
      root
        ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        ?.focus()
    );
  };

  const folder = treeOf(files);
  const branch = (at: Folder, prefix: string): ReactNode => [
    ...[...at.folders].map(([name, sub]) => (
      <TreeView.Item
        key={`${prefix}${name}/`}
        value={`${prefix}${name}/`}
        label={name}
        icon={<Icon name="folder" />}
      >
        {branch(sub, `${prefix}${name}/`)}
      </TreeView.Item>
    )),
    ...at.files.map(f => {
      const pairOf = versionPair(f, f.versions.length - 1);
      // Counted only while Files shows, so the other views never diff
      // every file.
      const counts =
        tab === 'files' && pairOf.before !== undefined
          ? diffCountsCached(pairOf.before, pairOf.after)
          : undefined;
      return (
        <TreeView.Item
          key={f.path}
          value={f.path}
          icon={<Icon name="file-code" />}
          label={
            // Wraps, so a phone's narrow row holds its tags.
            <Flex alignItems="center" flexWrap="wrap" gap="1">
              <Span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                {fileName(f.path)}
              </Span>
              {f.isNew && (
                <Tag color="success" isLight mb="0">
                  {labels.newFile}
                </Tag>
              )}
              {counts && !f.isNew && <Counts {...counts} labels={labels} />}
            </Flex>
          }
        />
      );
    }),
  ];
  const folders: string[] = [];
  const walk = (at: Folder, prefix: string) =>
    at.folders.forEach((sub, name) => {
      folders.push(`${prefix}${name}/`);
      walk(sub, `${prefix}${name}/`);
    });
  walk(folder, '');

  // Bulma draws the tab row's rule under the list alone, so the buttons
  // beside it carry the same rule, from the tabs' own variables.
  const rule = {
    borderBottom:
      'var(--bulma-tabs-border-bottom-width) var(--bulma-tabs-border-bottom-style) var(--bulma-tabs-border-bottom-color)',
  } as const;

  return (
    <Tabs
      value={TABS.indexOf(tab)}
      onChange={index => setTab(TABS[index])}
      mb="0"
      display="flex"
      flexDirection="column"
      className="chat-panel"
    >
      {overPage && (
        <Flex alignItems="center" px="1" style={rule}>
          <IconButton
            icon={<Icon name="arrow-left" />}
            aria-label={labels.back}
            color="ghost"
            textColor="grey"
            onClick={onClose}
          />
        </Flex>
      )}
      <Tabs.List>
        <Tabs.Tab index={0} icon="code">
          {labels.code}
        </Tabs.Tab>
        <Tabs.Tab index={1} icon="eye">
          {labels.preview}
        </Tabs.Tab>
        <Tabs.Tab index={2} icon="folder-tree">
          <Span>{labels.files}</Span>
          <Tag isRounded ml="2" mb="0">
            {files.length}
          </Tag>
        </Tabs.Tab>
      </Tabs.List>
      <Flex alignItems="center" gap="1" px="2" style={rule}>
        {file && tab === 'code' && (
          <>
            <CopyButton
              value={pair?.after ?? ''}
              showLabel={false}
              color="ghost"
              textColor="grey"
              labels={{ copy: labels.copyFile }}
            />
            <IconButton
              icon={<Icon name="download" />}
              aria-label={labels.download}
              color="ghost"
              textColor="grey"
              onClick={() =>
                saveFile(fileName(file.path), pair?.after ?? '', 'text/plain')
              }
            />
          </>
        )}
        {!overPage && (
          <IconButton
            icon={<Icon name="xmark" />}
            aria-label={labels.close}
            color="ghost"
            textColor="grey"
            onClick={onClose}
          />
        )}
      </Flex>
      <Tabs.Content className="chat-panel-views">
        <Tabs.Content.Item index={0} className="chat-panel-view">
          {file ? (
            <>
              <Flex
                alignItems="center"
                flexWrap="wrap"
                gap="2"
                px="4"
                py="2"
                className="chat-panel-toolbar"
              >
                {filePicker}
                {listing && <Counts {...diffCounts(listing)} labels={labels} />}
                <Span flexGrow="1" />
                <SegmentedControl
                  aria-label={labels.show}
                  size="small"
                  color="primary"
                  value={listing ? view : 'file'}
                  onChange={value => setView(value as 'changes' | 'file')}
                >
                  <SegmentedControl.Segment
                    value="changes"
                    isDisabled={!listing}
                  >
                    <Icon name="code-compare" />
                    <span>{labels.changes}</span>
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="file">
                    <Icon name="file-lines" />
                    <span>{labels.wholeFile}</span>
                  </SegmentedControl.Segment>
                </SegmentedControl>
              </Flex>
              <ScrollArea
                orientation="vertical"
                flexGrow="1"
                aria-label={labels.code}
                style={{ minHeight: 0 }}
              >
                {!listing && (
                  <Block px="4" pt="3" mb="0" textSize="7" textColor="grey">
                    {labels.original}
                  </Block>
                )}
                {listing && view === 'changes' ? (
                  <CodeBlock
                    code={listing.map(line => line.text).join('\n')}
                    language={file.language}
                    showLanguage={false}
                    showCopyButton={false}
                    addedLines={listing.flatMap((line, i) =>
                      line.kind === 'added' ? [i + 1] : []
                    )}
                    removedLines={listing.flatMap((line, i) =>
                      line.kind === 'removed' ? [i + 1] : []
                    )}
                    aria-label={labels.codeName(
                      fileName(file.path),
                      version + 1,
                      true
                    )}
                    className="chat-panel-code"
                  />
                ) : (
                  <CodeBlock
                    code={pair?.after ?? ''}
                    language={file.language}
                    showLanguage={false}
                    showCopyButton={false}
                    showLineNumbers
                    highlightLines={
                      listing
                        ? listing
                            .filter(line => line.kind !== 'removed')
                            .flatMap((line, i) =>
                              line.kind === 'added' ? [i + 1] : []
                            )
                        : undefined
                    }
                    aria-label={labels.codeName(
                      fileName(file.path),
                      version + 1,
                      false
                    )}
                    className="chat-panel-code"
                  />
                )}
              </ScrollArea>
              <Flex
                alignItems="center"
                flexWrap="wrap"
                gap="2"
                px="3"
                py="2"
                className="chat-panel-foot"
              >
                {pager}
                <Span flexGrow="1" />
                {patch && (
                  <>
                    <CopyButton
                      value={patch}
                      size="small"
                      labels={{ copy: labels.copyPatch }}
                    />
                    <Button
                      size="small"
                      color="primary"
                      onClick={() =>
                        saveFile(
                          `${fileName(file.path)}.patch`,
                          patch,
                          'text/x-diff'
                        )
                      }
                    >
                      <Icon name="download" />
                      <span>{labels.downloadPatch}</span>
                    </Button>
                  </>
                )}
              </Flex>
            </>
          ) : null}
        </Tabs.Content.Item>
        <Tabs.Content.Item index={1} className="chat-panel-view">
          <Flex
            alignItems="center"
            gap="2"
            px="3"
            py="2"
            className="chat-panel-toolbar"
          >
            <Span
              display="flex"
              alignItems="center"
              gap={2}
              flexGrow="1"
              px="3"
              py="1"
              textSize="7"
              textColor="grey"
              radius="normal"
              // The scheme's third shade, which Span's helpers don't paint.
              style={{
                minWidth: 0,
                background: 'var(--bulma-scheme-main-ter)',
              }}
            >
              <Icon name="cube" />
              {file && <Strong>{fileName(file.path)}</Strong>}
            </Span>
            {/* Only with something to size or reload. */}
            {Preview && (
              <>
                <SegmentedControl
                  aria-label={labels.previewWidth}
                  size="small"
                  color="primary"
                  value={narrow ? 'narrow' : 'wide'}
                  onChange={value => setNarrow(value === 'narrow')}
                  displayMobile="none"
                >
                  <SegmentedControl.Segment value="wide">
                    <Icon name="desktop" />
                    <span>{labels.wide}</span>
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="narrow">
                    <Icon name="mobile-screen" />
                    <span>{labels.narrow}</span>
                  </SegmentedControl.Segment>
                </SegmentedControl>
                <IconButton
                  icon={<Icon name="rotate-right" />}
                  aria-label={labels.reload}
                  color="ghost"
                  textColor="grey"
                  onClick={() => setReloads(n => n + 1)}
                />
              </>
            )}
          </Flex>
          <ScrollArea
            orientation="vertical"
            flexGrow="1"
            aria-label={labels.preview}
            className="chat-panel-canvas"
            style={{ minHeight: 0 }}
          >
            {Preview ? (
              <Flex
                // A new file, or Reload, starts its preview afresh, so one
                // that failed doesn't hide the next.
                key={`${file?.path}:${reloads}`}
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                gap="5"
                p="5"
                mx="auto"
                style={{
                  // A small phone's width.
                  maxWidth: narrow ? '20rem' : undefined,
                  minHeight: '100%',
                }}
              >
                <PreviewBoundary message={labels.previewFailed}>
                  <Preview />
                </PreviewBoundary>
              </Flex>
            ) : (
              <EmptyState
                icon={<Icon name="eye-slash" />}
                title={labels.noPreview}
                titleAs="h3"
                description={labels.noPreviewText}
                py="6"
              />
            )}
          </ScrollArea>
          <Flex
            alignItems="center"
            gap="2"
            px="3"
            py="2"
            className="chat-panel-foot"
          >
            {pager}
            <Span flexGrow="1" />
            <Span textSize="7" textColor="grey" displayTouch="none">
              <Icon name="lock" size="small" />
              <span>{labels.sandboxed}</span>
            </Span>
            {file && (
              <CopyButton
                value={pair?.after ?? ''}
                size="small"
                labels={{ copy: labels.copyCode }}
              />
            )}
          </Flex>
        </Tabs.Content.Item>
        <Tabs.Content.Item index={2} className="chat-panel-view">
          <ScrollArea
            orientation="vertical"
            flexGrow="1"
            p="3"
            aria-label={labels.files}
            style={{ minHeight: 0 }}
          >
            <TreeView
              ref={treeRef}
              aria-label={labels.files}
              selectionMode="single"
              selected={file?.path ?? null}
              defaultExpanded={folders}
              onSelectedChange={value => {
                if (value.endsWith('/')) return;
                setPath(value);
                showCode();
              }}
              // The tree tells no one when its selected item is picked
              // again, so a click or Enter on the open file, a leaf, goes
              // back to Code from here.
              onClick={event => {
                if (isOpenFile(event.target)) showCode();
              }}
              onKeyDown={event => {
                if (event.key === 'Enter' && isOpenFile(event.target))
                  showCode();
              }}
            >
              {branch(folder, '')}
            </TreeView>
          </ScrollArea>
        </Tabs.Content.Item>
      </Tabs.Content>
    </Tabs>
  );
}

/**
 * The side panel, for app-shell's `aside`. Beside the page from AppFrame's
 * breakpoint up, it's the frame's aside; below it, a Sidebar from the right
 * across the whole screen, with a button back to the chat.
 */
export function ChatPanel({
  open,
  onClose,
  files,
  file: fileProp,
  defaultFile,
  onFileChange,
  tab: tabProp,
  defaultTab = 'code',
  onTabChange,
  previews = {},
  width = 'min(42rem, 52vw)',
  labels: labelsProp,
}: ChatPanelProps) {
  const labels = { ...LABELS, ...labelsProp };
  const frame = useAppFrame();
  const [path, setOwnPath] = useControlled(
    fileProp,
    defaultFile ?? files[0]?.path ?? ''
  );
  const setPath = (next: string) => {
    setOwnPath(next);
    onFileChange?.(next);
  };
  const [tab, setOwnTab] = useControlled(tabProp, defaultTab);
  const setTab = (next: PanelTab) => {
    setOwnTab(next);
    onTabChange?.(next);
  };
  // What opened the panel, when it kept the focus: closing the panel from
  // inside takes the focus with it, so it goes back there. The Sidebar does
  // this for itself. Safari doesn't focus a button that's clicked, so there
  // the opener is the last one pressed inside what has the focus.
  const openerRef = useRef<Element | null>(null);
  const pressedRef = useRef<Element | null>(null);
  useEffect(() => {
    const note = ({ target }: MouseEvent) => {
      pressedRef.current =
        target instanceof Element ? target.closest('button, a[href]') : null;
      // A panel that opens later, as when a reply is done, had no button.
      setTimeout(() => (pressedRef.current = null));
    };
    if (open) {
      const held = document.activeElement;
      const pressed = pressedRef.current;
      openerRef.current = pressed && held?.contains(pressed) ? pressed : held;
      return;
    }
    openerRef.current = null;
    pressedRef.current = null;
    document.addEventListener('click', note, true);
    return () => document.removeEventListener('click', note, true);
  }, [open]);
  const close = () => {
    const opener = openerRef.current;
    onClose();
    requestAnimationFrame(() => {
      if (opener instanceof HTMLElement && opener.isConnected)
        focusIfLost(opener);
    });
  };
  const body = (overPage: boolean) => (
    <PanelBody
      files={files}
      path={path}
      setPath={setPath}
      tab={tab}
      setTab={setTab}
      previews={previews}
      onClose={overPage ? onClose : close}
      overPage={overPage}
      labels={labels}
    />
  );

  if (frame?.isDrawer)
    return (
      <Sidebar
        isOpen={open}
        onClose={onClose}
        position="right"
        isFullwidth
        aria-label={labels.panel}
        className="chat-panel-sheet"
      >
        {open && body(true)}
      </Sidebar>
    );
  if (!open) return null;
  return (
    <AppFrame.Aside
      aria-label={labels.panel}
      width={width}
      p="0"
      className="chat-panel-aside"
    >
      {body(false)}
    </AppFrame.Aside>
  );
}
