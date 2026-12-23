import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link, matchPath, useLocation, useNavigate } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  ColorInput,
  ColorSwatch,
  Content,
  Dropzone,
  EmptyState,
  File as FilePicker,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Span,
  Splitter,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { ProjectIcon, whenLabel } from '../../blocks/chat-sidebar';
import { useScrollPlace } from '../../blocks/scroll-memory';
import { PROJECTS } from '../../chat/seed.ts';
import { snippetOf, useChats } from '../../chat/store.tsx';
import { CapNotice } from '../../composites/Notices.tsx';
import { ChatComposer } from '../../composites/ChatComposer.tsx';
import { Panel } from '../../composites/app/Page.tsx';
import { useNarrow } from '../../composites/app/useNarrow.ts';
import { useVisitState } from '../../visit.tsx';

/** A file's size the way a file list writes it. */
/** The most one project file may weigh, in bytes. */
const MAX_SIZE = 20_000_000;

const sizeOf = (bytes: number) =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1000))} KB`;

const ICONS: Record<string, string> = {
  pdf: 'file-pdf',
  jpg: 'file-image',
  png: 'file-image',
  docx: 'file-word',
  xlsx: 'file-excel',
  txt: 'file-lines',
};
const iconOf = (name: string) =>
  ICONS[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'file';

/** The label colors a project can take. They're data, shown as swatches. */
const LABELS = [
  { color: 'hsl(153, 53%, 40%)', label: 'Moss' },
  { color: 'hsl(202, 67%, 36%)', label: 'Lake' },
  { color: 'hsl(42, 90%, 50%)', label: 'Sand' },
  { color: 'hsl(348, 70%, 52%)', label: 'Rosehip' },
];
const STARTING: Record<string, string> = {
  garden: LABELS[0].color,
  report: LABELS[1].color,
  spanish: LABELS[2].color,
};

/**
 * A project: its chats and a composer that starts a new one in it on one
 * side, and on the other what every chat in it is told and the files each
 * can read. The two sides share a Splitter on a wide screen and stack on a
 * narrow one.
 */
export function Project() {
  const { pathname } = useLocation();
  const id = matchPath('/app/projects/:id', pathname)?.params.id;
  const project = PROJECTS.find(p => p.id === id) ?? PROJECTS[0];
  // Keyed by the project, so one project's edits never show on another.
  return <ProjectPage key={project.id} project={project} />;
}

/**
 * What scrolls on the page, which Back returns to where it was left. Each
 * layout draws its own, so the place is still kept after the window's width
 * changes the layout.
 */
function Scroller({
  style,
  children,
}: {
  style: CSSProperties;
  children: ReactNode;
}) {
  const place = useScrollPlace();
  return (
    <Flex
      ref={place}
      flexDirection="column"
      style={{ overflowY: 'auto', ...style }}
    >
      {children}
    </Flex>
  );
}

function ProjectPage({ project }: { project: (typeof PROJECTS)[number] }) {
  const store = useChats();
  const navigate = useNavigate();
  const narrow = useNarrow();

  // What was saved stays for the visit, so it is here after a chat.
  const at = `project:${project.id}`;
  const [saved, setSaved] = useVisitState(
    `${at}:instructions`,
    project.instructions
  );
  const [instructions, setInstructions] = useState(saved);
  const [files, setFiles] = useVisitState(`${at}:files`, project.files);
  const [added, setAdded] = useVisitState<File[]>(`${at}:added`, []);
  const [label, setLabel] = useVisitState(
    `${at}:label`,
    STARTING[project.id] ?? LABELS[1].color
  );
  const [tooBig, setTooBig] = useState<string[]>([]);

  const chats = store.chats
    .filter(
      chat => chat.metadata?.projectId === project.id && !chat.metadata.archived
    )
    .sort(
      (a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt)
    );
  const start = (first: { text: string; files: File[] }) => {
    const chat = store.start(first, project.id);
    navigate(`/app/chats/${chat}`);
  };
  // The picker holds files to the size the drop area does.
  const add = (list: File[]) => {
    setTooBig(list.filter(file => file.size > MAX_SIZE).map(file => file.name));
    setAdded(now => [
      ...now,
      ...list.filter(
        file =>
          file.size <= MAX_SIZE && !now.some(other => other.name === file.name)
      ),
    ]);
  };

  const main = (
    <Block mb="0" p="5">
      <Flex alignItems="center" gap="3" mb="5" flexWrap="wrap">
        <ProjectIcon project={project} size="normal" />
        <Block mb="0" style={{ flex: '1 1 12rem', minWidth: 0 }}>
          <Title as="h2" textSize="3" mb="1">
            {project.name}
          </Title>
          <Flex alignItems="center" gap="2">
            <ColorSwatch
              color={label}
              label={`Label: ${LABELS.find(l => l.color === label)?.label ?? 'your own color'}`}
              size="small"
              isRounded
            />
            <Span textSize="7" textColor="grey">
              {chats.length === 1 ? '1 chat' : `${chats.length} chats`},{' '}
              {files.length + added.length} files
            </Span>
          </Flex>
        </Block>
        <Button as={Link} to="/app/chats">
          <Icon name="clock-rotate-left" />
          <span>All chats</span>
        </Button>
      </Flex>

      {store.capped(store.modelId) ? (
        <CapNotice modelId={store.modelId} onSwitch={store.setModelId} />
      ) : (
        <ChatComposer
          modelId={store.modelId}
          onPickModel={store.setModelId}
          onSend={start}
          placeholder={`New chat in ${project.name}`}
          hint={false}
        />
      )}
      <Paragraph textSize="7" textColor="grey" mt="2">
        Chats here follow the project's instructions and can read its files.
      </Paragraph>

      <Title as="h3" textSize="5" mt="5" mb="3">
        Chats in this project
      </Title>
      {chats.length === 0 ? (
        <Box className="is-outlined">
          <EmptyState
            icon="comments"
            size="small"
            title="No chats here yet"
            description="Ask something above to start the first one."
          />
        </Box>
      ) : (
        <Box className="is-outlined" p="0" overflow="hidden">
          {chats.map((chat, index) => (
            <Flex
              key={chat.id}
              alignItems="center"
              gap="3"
              px="4"
              py="3"
              style={
                index
                  ? { borderTop: '1px solid var(--bulma-border-weak)' }
                  : undefined
              }
            >
              <Icon name="message" textColor="grey" />
              <Block mb="0" style={{ flex: '1 1 0', minWidth: 0 }}>
                <Paragraph textWeight="semibold" mb="0">
                  <Link to={`/app/chats/${chat.id}`}>{chat.title}</Link>
                </Paragraph>
                <Paragraph
                  textSize="7"
                  textColor="grey"
                  mb="0"
                  overflow="hidden"
                  style={{ textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {snippetOf(store.threadOf(chat.id)) || 'Nothing said yet'}
                </Paragraph>
              </Block>
              <Span textSize="7" textColor="grey" style={{ flexShrink: 0 }}>
                {whenLabel(chat.updatedAt ?? chat.createdAt)}
              </Span>
            </Flex>
          ))}
        </Box>
      )}
    </Block>
  );

  const side = (
    <Block mb="0" p="5">
      <Panel
        icon="scroll"
        title="Instructions"
        note="What every chat in this project is told first."
        mb="5"
      >
        <TextArea
          aria-label="Project instructions"
          hasAutoSize
          minRows={4}
          maxRows={12}
          value={instructions}
          onChange={event => setInstructions(event.target.value)}
        />
        <Buttons mt="3" mb="0">
          <Button
            color="primary"
            size="small"
            isDisabled={instructions === saved}
            onClick={() => setSaved(instructions)}
          >
            Save
          </Button>
          <Button
            size="small"
            isDisabled={instructions === saved}
            onClick={() => setInstructions(saved)}
          >
            Undo changes
          </Button>
        </Buttons>
      </Panel>

      <Panel
        icon="paperclip"
        title="Files"
        note="Chats in this project can read these."
        mb="5"
      >
        {files.map(file => (
          <Flex key={file.name} alignItems="center" gap="3" py="2">
            <Icon name={iconOf(file.name)} textColor="grey" />
            <Block mb="0" style={{ flex: '1 1 0', minWidth: 0 }}>
              <Paragraph mb="0" style={{ overflowWrap: 'anywhere' }}>
                {file.name}
              </Paragraph>
              <Paragraph textSize="7" textColor="grey" mb="0">
                {sizeOf(file.size)}
              </Paragraph>
            </Block>
            <IconButton
              icon="xmark"
              size="small"
              aria-label={`Remove ${file.name}`}
              onClick={() =>
                setFiles(list => list.filter(other => other !== file))
              }
            />
          </Flex>
        ))}
        <Dropzone
          label="Add files"
          hint="Drop files here, up to 20 MB each. They stay in this browser."
          size="small"
          maxSize={MAX_SIZE}
          multiple
          files={added}
          onFilesChange={setAdded}
        />
        <FilePicker
          size="small"
          mt="3"
          multiple
          buttonLabel="Choose from this device"
          iconLeft={<Icon name="upload" />}
          aria-label="Choose files from this device"
          onChange={event => {
            add([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
        {tooBig.length > 0 && (
          <Paragraph textColor="danger" textSize="7" mt="2" mb="0" role="alert">
            Over 20 MB, so not added: {tooBig.join(', ')}
          </Paragraph>
        )}
      </Panel>

      <Panel
        icon="palette"
        title="Label"
        note="The color this project's chats are marked with."
      >
        <ColorInput
          aria-label="Label color"
          value={label}
          onChange={setLabel}
          swatches={LABELS}
          position="top-left"
        />
        <Content textSize="7" textColor="grey" mt="2" mb="0">
          <p>Only you see a project's label.</p>
        </Content>
      </Panel>
    </Block>
  );

  if (narrow)
    return (
      <Scroller style={{ flexGrow: 1, minHeight: 0 }}>
        {main}
        {side}
      </Scroller>
    );
  return (
    <Splitter height="100%" style={{ flexGrow: 1, minHeight: 0 }}>
      <Splitter.Pane label="Chats" defaultSize={62} minSize={40}>
        <Scroller style={{ height: '100%' }}>{main}</Scroller>
      </Splitter.Pane>
      <Splitter.Pane label="Instructions and files" minSize={24}>
        <Block mb="0" style={{ height: '100%', overflowY: 'auto' }}>
          {side}
        </Block>
      </Splitter.Pane>
    </Splitter>
  );
}
