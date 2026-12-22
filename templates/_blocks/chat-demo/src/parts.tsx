/**
 * The pieces a chat demo shows that bestax-ai doesn't have yet (#2459 plans
 * each one: Suggestions, MessageActions, Sources and Approval), built from
 * bestax-bulma's components until it does.
 */
import { useState } from 'react';
import type { ChatToolCallPart } from '@allxsmith/bestax-ai';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  CopyButton,
  DescriptionList,
  Icon,
  IconButton,
  Span,
  Strong,
  Tag,
  Tags,
  TextArea,
} from '@allxsmith/bestax-bulma';
import type { DemoAction, DemoPrompt, DemoSource } from './script';

/** The Font Awesome icon for a file, from its name's extension. */
export function fileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  // Own keys only, so a file named after one of an object's built-ins
  // falls back as an unknown kind.
  const known: Record<string, string> = {
    pdf: 'file-pdf',
    csv: 'file-csv',
    xlsx: 'file-excel',
    docx: 'file-word',
    md: 'file-lines',
    txt: 'file-lines',
    png: 'file-image',
    jpg: 'file-image',
    jpeg: 'file-image',
  };
  const key = ext ?? '';
  return Object.hasOwn(known, key) ? known[key] : 'file';
}

/**
 * Starter prompts: a label over small rounded outlined Buttons that wrap,
 * each row starting at the label's edge, or, for an empty chat, a grid of
 * Buttons each with its icon on a soft tile and its hint.
 */
export function Suggestions({
  prompts,
  onPick,
  layout = 'chips',
  label = 'Try asking',
  disabled,
}: {
  prompts: DemoPrompt[];
  onPick: (prompt: string) => void;
  layout?: 'chips' | 'cards';
  label?: string;
  disabled?: boolean;
}) {
  if (layout === 'cards') {
    return (
      <Columns isMultiline gap={2} role="group" aria-label={label}>
        {prompts.map((prompt, index) => (
          <Column key={`${index}-${prompt.prompt}`} sizeTablet="half">
            <Button
              isFullwidth
              textAlign="left"
              py="2"
              px="3"
              isDisabled={disabled}
              onClick={() => onPick(prompt.prompt)}
              style={{ height: 'auto', whiteSpace: 'normal' }}
            >
              <Icon
                name={prompt.icon}
                bgColor="primary"
                backgroundColorShade="soft"
                textColor="primary"
                colorShade="on-scheme"
                radius="normal"
                size="medium"
                mr="2"
              />
              <Span
                display="flex"
                flexDirection="column"
                alignItems="flex-start"
                flexGrow="1"
              >
                <Strong textSize="7">{prompt.prompt}</Strong>
                {prompt.hint && (
                  <Span textSize="7" textColor="grey">
                    {prompt.hint}
                  </Span>
                )}
              </Span>
            </Button>
          </Column>
        ))}
      </Columns>
    );
  }
  // The label on a line of its own, so the chips start at one edge however
  // many rows they wrap onto.
  return (
    <Span
      display="flex"
      flexDirection="column"
      rowGap={1}
      role="group"
      aria-label={label}
    >
      <Span
        textSize="7"
        textWeight="semibold"
        textColor="grey"
        aria-hidden="true"
      >
        {label}
      </Span>
      <Span display="flex" flexWrap="wrap" gap={2}>
        {prompts.map((prompt, index) => (
          <Button
            key={`${index}-${prompt.prompt}`}
            size="small"
            isRounded
            isOutlined
            color="primary"
            isDisabled={disabled}
            onClick={() => onPick(prompt.prompt)}
          >
            <Icon name={prompt.icon} />
            <span>{prompt.prompt}</span>
          </Button>
        ))}
      </Span>
    </Span>
  );
}

/** A reply's sources: each doc as a rounded Tag with its icon and page. */
export function SourceList({ sources }: { sources: DemoSource[] }) {
  if (!sources.length) return null;
  return (
    <Span display="flex" flexWrap="wrap" alignItems="center" gap={2} mt="3">
      <Span textSize="7" textWeight="semibold" textColor="grey">
        Sources
      </Span>
      <Tags mb="0">
        {sources.map((source, index) => (
          <Tag
            key={`${index}-${source.title}`}
            isRounded
            color="primary"
            isLight
            mb="0"
          >
            <Icon name={fileIcon(source.title)} size="small" />
            <span>{source.title}</span>
            {source.page !== undefined && (
              <Span textWeight="normal" ml="1">
                p. {source.page}
              </Span>
            )}
          </Tag>
        ))}
      </Tags>
    </Span>
  );
}

/** What a reader can do with a finished reply: copy it, rate it, or have it written again. */
export function ReplyActions({
  text,
  onRegenerate,
}: {
  text: string;
  onRegenerate?: () => void;
}) {
  const [rating, setRating] = useState<'good' | 'bad' | null>(null);
  const rate = (value: 'good' | 'bad') =>
    setRating(current => (current === value ? null : value));
  return (
    // Icon buttons only, so they share a row in a reply as narrow as a
    // phone's.
    <Buttons mb="0" mt="2">
      <CopyButton value={text} size="small" showLabel={false} />
      <IconButton
        icon={<Icon name="thumbs-up" />}
        aria-label="Good answer"
        aria-pressed={rating === 'good'}
        color={rating === 'good' ? 'primary' : undefined}
        isLight={rating === 'good'}
        size="small"
        onClick={() => rate('good')}
      />
      <IconButton
        icon={<Icon name="thumbs-down" />}
        aria-label="Bad answer"
        aria-pressed={rating === 'bad'}
        color={rating === 'bad' ? 'primary' : undefined}
        isLight={rating === 'bad'}
        size="small"
        onClick={() => rate('bad')}
      />
      {onRegenerate && (
        <IconButton
          icon={<Icon name="rotate-right" />}
          aria-label="Write it again"
          size="small"
          onClick={onRegenerate}
        />
      )}
    </Buttons>
  );
}

/** What a tool call holds, as the script's replies write it. */
interface ActionInput {
  fields?: { label: string; value: string }[];
  body?: string;
}

/**
 * A tool call that waits for the user: what it will do, laid out in a Box,
 * with buttons to approve it, edit its text first, or refuse it. Once it's
 * decided, a line in a soft shade says what happened.
 */
export function ApprovalCard({
  action,
  call,
  onRespond,
}: {
  action: DemoAction;
  call: ChatToolCallPart;
  onRespond: (decision: { approved: boolean; input?: unknown }) => void;
}) {
  const input = (call.approval?.input ?? call.input ?? {}) as ActionInput;
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(input.body ?? action.body);
  const waiting = call.state === 'awaiting-approval';

  if (
    call.state === 'output-available' ||
    call.state === 'denied' ||
    call.state === 'output-error'
  ) {
    const done = call.state === 'output-available';
    // A call still waiting when the reader sent something else, or stopped
    // the chat, ends as an error: nothing ran.
    const note = done
      ? action.doneNote
      : call.state === 'denied'
        ? action.refusedNote
        : 'Stopped before you decided, so nothing changed.';
    return (
      // No bottom margin of its own: Bulma spaces a Box from what follows it,
      // and gives the last one none.
      <Box
        mt="3"
        py="2"
        px="3"
        shadow="shadowless"
        bgColor={done ? 'success' : 'scheme-main-ter'}
        backgroundColorShade={done ? 'soft' : undefined}
        textColor={done ? 'success' : undefined}
        colorShade={done ? 'on-scheme' : undefined}
        display="flex"
        gap={2}
        alignItems="flex-start"
        role="status"
      >
        <Icon name={done ? 'circle-check' : 'ban'} />
        <span>
          {note}
          {done && input.body && (
            <Span display="block" textSize="7" mt="1">
              {input.body}
            </Span>
          )}
        </span>
      </Box>
    );
  }

  return (
    <Box mt="3" p="4">
      <Span
        display="flex"
        flexWrap="wrap"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
      >
        <Strong display="flex" alignItems="center" gap={2}>
          <Icon
            name={action.icon}
            bgColor="primary"
            backgroundColorShade="soft"
            textColor="primary"
            colorShade="on-scheme"
            radius="normal"
            size="medium"
          />
          {action.title}
        </Strong>
        <Tag isRounded color="warning" isLight>
          <Icon
            name={waiting ? 'hand' : 'spinner'}
            features={waiting ? undefined : 'fa-spin'}
            size="small"
          />
          <span>{waiting ? 'Waiting for you' : 'Working on it'}</span>
        </Tag>
      </Span>
      <DescriptionList orientation="horizontal" mt="3" textSize="7">
        {(input.fields ?? action.fields).map(field => (
          <DescriptionList.Item
            key={field.label}
            label={field.label}
            value={field.value}
          />
        ))}
      </DescriptionList>
      {editing ? (
        <TextArea
          aria-label={`${action.title}: the text`}
          autoFocus
          value={body}
          onChange={event => setBody(event.target.value)}
          hasAutoSize
          minRows={3}
          maxRows={8}
          mt="3"
        />
      ) : (
        <Box
          mt="3"
          mb="0"
          py="2"
          px="3"
          textSize="7"
          bgColor="scheme-main-ter"
          shadow="shadowless"
        >
          {body}
        </Box>
      )}
      <Buttons mt="3" mb="0">
        <Button
          size="small"
          color="primary"
          isDisabled={!waiting}
          onClick={() =>
            onRespond({ approved: true, input: { ...input, body } })
          }
        >
          <Icon name={action.icon} />
          <span>{action.confirm}</span>
        </Button>
        <Button
          size="small"
          isDisabled={!waiting}
          onClick={() => setEditing(on => !on)}
        >
          <Icon name="pen" />
          <span>{editing ? 'Done editing' : 'Edit'}</span>
        </Button>
        <Button
          size="small"
          color="ghost"
          isDisabled={!waiting}
          onClick={() => onRespond({ approved: false })}
        >
          Don't {action.confirm.split(' ')[0].toLowerCase()}
        </Button>
      </Buttons>
    </Box>
  );
}
