import { Fragment, useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Checkboxes,
  DateTimeInput,
  Dialog,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Span,
  StatusRegion,
  Switch,
  Taginput,
  TextArea,
  type TaginputTag,
} from '@allxsmith/bestax-bulma';
import { MEMORIES, type Memory } from '../../app/data.ts';
import {
  MOMENT_FORMAT,
  parseMoment,
  sayWhy,
  useRefused,
} from '../../composites/typedDay.ts';
import { Panel, Row } from '../../composites/app/Page.tsx';
import { SettingsShell } from '../../composites/app/SettingsShell.tsx';
import { useSettings } from '../../settings.tsx';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import { useVisitState } from '../../visit.tsx';

const LIMIT = 1500;

/** A custom instruction: a textarea with how much of its room is used. */
function Instruction({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <TextArea
      label={label}
      placeholder={placeholder}
      rows={4}
      maxLength={LIMIT}
      value={value}
      onChange={event => onChange(event.target.value)}
      message={`${value.length.toLocaleString('en-US')} of ${LIMIT.toLocaleString('en-US')}`}
    />
  );
}

/**
 * Memory and instructions: what Skimstone has kept between chats, each
 * memory to edit or forget, what it may never keep, and the two standing
 * instructions every chat starts from.
 */
export function SettingsMemory() {
  const { settings, set } = useSettings();
  // Kept for the visit: what was forgotten stays forgotten after a look at
  // another page.
  const [memories, setMemories] = useVisitState('memory:list', MEMORIES);
  const [editing, setEditing] = useState<Memory>();
  const [adding, setAdding] = useState('');
  const [asking, setAsking] = useState(false);
  const [never, setNever] = useVisitState<TaginputTag[]>('memory:never', [
    'Health',
    'Money',
  ]);
  const [sources, setSources] = useVisitState('memory:sources', [
    'chats',
    'projects',
  ]);
  const [paused, setPaused] = useVisitState<Date | null>('memory:paused', null);
  const { refused, said, onBlur } = useRefused(parseMoment, [paused], date =>
    date < new Date() ? 'That time has passed' : undefined
  );
  const [about, setAbout] = useVisitState(
    'memory:about',
    'I design for print and web. I like plain answers with the reasoning shown.'
  );
  const [style, setStyle] = useVisitState(
    'memory:style',
    'Be brief. Use metric units. Say when you are not sure.'
  );

  const keepFocus = useKeepFocus();
  /** Closes the editor and goes back to the button that opened it. */
  const doneEditing = () => {
    if (editing) keepFocus(`#edit-${editing.id}`);
    setEditing(undefined);
  };
  const forget = (id: string) => {
    const at = memories.findIndex(memory => memory.id === id);
    // The next one down, else the one above, else the box to add one.
    const near = memories[at + 1] ?? memories[at - 1];
    keepFocus(...(near ? [`#forget-${near.id}`] : []), '#memory-add');
    setMemories(list => list.filter(other => other.id !== id));
  };
  const save = () => {
    if (!editing) return;
    setMemories(list =>
      list.map(memory => (memory.id === editing.id ? editing : memory))
    );
    doneEditing();
  };
  const add = () => {
    const text = adding.trim();
    if (!text) return;
    setMemories(list => [
      { id: `m${Date.now()}`, text, saved: 'Today' },
      ...list,
    ]);
    setAdding('');
    // The button has nothing left to add, so the box takes the next one.
    document.getElementById('memory-add')?.focus();
  };

  return (
    <SettingsShell>
      <Panel
        icon="bookmark"
        title="Memory"
        note="What Skimstone keeps between chats, so you don't have to say it twice."
      >
        <Row
          label="Remember things between chats"
          help="Turn it off and nothing new is kept. What is here stays until you forget it."
        >
          <Switch
            color="primary"
            aria-label="Remember things between chats"
            checked={settings.memory}
            onChange={event => set({ memory: event.target.checked })}
          />
        </Row>

        {memories.length === 0 ? (
          <EmptyState
            icon="bookmark"
            size="small"
            title="Nothing remembered"
            description="Tell Skimstone something worth keeping, or add it here."
          />
        ) : (
          memories.map(memory => (
            <Flex
              key={memory.id}
              alignItems="center"
              gap="3"
              py="2"
              style={{ borderTop: '1px solid var(--bulma-border-weak)' }}
            >
              {editing?.id === memory.id ? (
                <Fragment key="editing">
                  <Block mb="0" style={{ flex: '1 1 0', minWidth: 0 }}>
                    <Input
                      id="memory-edit"
                      aria-label="Memory"
                      size="small"
                      value={editing.text}
                      onChange={event =>
                        setEditing({ ...editing, text: event.target.value })
                      }
                      onKeyDown={event => {
                        if (event.key !== 'Enter') return;
                        // Or the same press would open it again, on the
                        // button focus goes to.
                        event.preventDefault();
                        save();
                      }}
                    />
                  </Block>
                  <IconButton
                    icon="check"
                    size="small"
                    color="primary"
                    aria-label="Save this memory"
                    onClick={save}
                  />
                  <IconButton
                    icon="xmark"
                    size="small"
                    aria-label="Leave it as it was"
                    onClick={doneEditing}
                  />
                </Fragment>
              ) : (
                <Fragment key="reading">
                  <Block mb="0" style={{ flex: '1 1 0', minWidth: 0 }}>
                    <Paragraph mb="0">{memory.text}</Paragraph>
                    <Paragraph textSize="7" textColor="grey" mb="0">
                      Saved {memory.saved}
                    </Paragraph>
                  </Block>
                  <IconButton
                    icon="pen"
                    size="small"
                    aria-label={`Edit: ${memory.text}`}
                    id={`edit-${memory.id}`}
                    onClick={() => {
                      setEditing(memory);
                      keepFocus('#memory-edit');
                    }}
                  />
                  <IconButton
                    icon="trash"
                    size="small"
                    aria-label={`Forget: ${memory.text}`}
                    id={`forget-${memory.id}`}
                    onClick={() => forget(memory.id)}
                  />
                </Fragment>
              )}
            </Flex>
          ))
        )}

        <Flex gap="2" mt="3" alignItems="flex-start">
          <Block mb="0" style={{ flex: '1 1 0', minWidth: 0 }}>
            <Input
              id="memory-add"
              aria-label="Something to remember"
              placeholder="Add something to remember"
              value={adding}
              onChange={event => setAdding(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && add()}
            />
          </Block>
          <Button onClick={add} isDisabled={!adding.trim()}>
            Add
          </Button>
        </Flex>
        <Buttons mt="3" mb="0">
          <Button
            color="danger"
            isOutlined
            isDisabled={memories.length === 0}
            onClick={() => setAsking(true)}
          >
            <Icon name="eraser" />
            <span>Forget everything</span>
          </Button>
        </Buttons>
      </Panel>

      <Panel icon="sliders" title="What memory may use">
        <Checkboxes label="Remember from" value={sources} onChange={setSources}>
          <Checkbox value="chats"> Chats </Checkbox>
          <Checkbox value="projects"> Project instructions </Checkbox>
          <Checkbox value="files"> Files I attach </Checkbox>
        </Checkboxes>
        <Taginput
          label="Never remember anything about"
          placeholder="Add a topic"
          value={never}
          onChange={setNever}
        />
        <DateTimeInput
          label="Pause memory until"
          placeholder="Not paused"
          value={paused}
          onChange={setPaused}
          min={new Date()}
          position="top-left"
          format={MOMENT_FORMAT}
          locale="en-US"
          hourFormat="12"
          parse={parseMoment}
          // The calendar opens from its button, since one that opened with
          // the field would take the focus from anyone typing.
          openOnFocus={false}
          mobileNative={false}
          iconLeftName=""
          triggerIconName="calendar-day"
          onBlur={onBlur}
          message={
            refused?.why ??
            (paused
              ? 'Nothing new is kept until then.'
              : 'Keeps nothing new until then. Type it like 12/31/2026, 5:00 PM.')
          }
          aria-invalid={refused ? true : undefined}
          messageColor={refused ? 'danger' : undefined}
        />
        <StatusRegion items={said} describe={sayWhy} />
      </Panel>

      <Panel
        icon="scroll"
        title="Custom instructions"
        note="Every new chat starts from these."
      >
        <Instruction
          label="What should Skimstone know about you?"
          placeholder="Your work, where you are, what you care about"
          value={about}
          onChange={setAbout}
        />
        <Instruction
          label="How should Skimstone answer?"
          placeholder="Length, tone, format"
          value={style}
          onChange={setStyle}
        />
      </Panel>

      <Box className="is-outlined" bgColor="scheme-main-bis">
        <Flex gap="3" alignItems="flex-start">
          <Icon name="ghost" textColor="grey" />
          <Block mb="0">
            <Paragraph textWeight="semibold" mb="1">
              Temporary chats
            </Paragraph>
            <Paragraph textSize="7" textColor="grey" mb="0">
              A temporary chat uses no memory, saves none and leaves the list
              when you close it.{' '}
              <Span>
                <Link to="/app">Start a chat</Link> and turn it on from the menu
                beside its title.
              </Span>
            </Paragraph>
          </Block>
        </Flex>
      </Box>

      <Dialog
        isOpen={asking}
        type="danger"
        title="Forget everything?"
        message="All of the memories here go for good. Your chats and instructions stay."
        confirmText="Forget everything"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setMemories([]);
          setAsking(false);
        }}
      />
    </SettingsShell>
  );
}
