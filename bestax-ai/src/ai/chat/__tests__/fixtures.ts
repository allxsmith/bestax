/**
 * Wire fixtures, written by hand from each provider's documented stream
 * format: the Messages API's streaming and citations pages, the chat
 * completions chunk reference, and the AI SDK's stream protocol page. Each
 * is the text of a response body. The ids and signatures are made up.
 */

/** One SSE event, as `event:` and `data:` lines and the blank line after. */
const sse = (type: string | undefined, data: unknown) =>
  `${type ? `event: ${type}\n` : ''}data: ${
    typeof data === 'string' ? data : JSON.stringify(data)
  }\n\n`;

const anthropic = (data: { type: string } & Record<string, unknown>) =>
  sse(data.type, data);

const start = (id = 'msg_01') =>
  anthropic({
    type: 'message_start',
    message: {
      id,
      type: 'message',
      role: 'assistant',
      content: [],
      model: 'claude-opus-5-5',
      stop_reason: null,
      stop_sequence: null,
      usage: { input_tokens: 12, output_tokens: 1 },
    },
  });

const blockStart = (index: number, content_block: Record<string, unknown>) =>
  anthropic({ type: 'content_block_start', index, content_block });
const delta = (index: number, value: Record<string, unknown>) =>
  anthropic({ type: 'content_block_delta', index, delta: value });
const blockStop = (index: number) =>
  anthropic({ type: 'content_block_stop', index });
const stopWith = (stop_reason: string) =>
  anthropic({
    type: 'message_delta',
    delta: { stop_reason, stop_sequence: null },
    usage: { output_tokens: 30 },
  });
const messageStop = anthropic({ type: 'message_stop' });
const ping = anthropic({ type: 'ping' });

export const anthropicText =
  start() +
  blockStart(0, { type: 'text', text: '' }) +
  ping +
  delta(0, { type: 'text_delta', text: 'Hello' }) +
  delta(0, { type: 'text_delta', text: ' there! ¿Qué tal? 👋' }) +
  blockStop(0) +
  stopWith('end_turn') +
  messageStop;

export const anthropicThinking =
  start() +
  blockStart(0, { type: 'thinking', thinking: '', signature: '' }) +
  delta(0, { type: 'thinking_delta', thinking: 'Add the two: 2 + 2' }) +
  delta(0, { type: 'thinking_delta', thinking: ' = 4.' }) +
  delta(0, { type: 'signature_delta', signature: 'c2lnLW9uZQ==' }) +
  blockStop(0) +
  blockStart(1, { type: 'redacted_thinking', data: 'ZW5jcnlwdGVk' }) +
  blockStop(1) +
  blockStart(2, { type: 'thinking', thinking: '', signature: '' }) +
  delta(2, { type: 'thinking_delta', thinking: '' }) +
  delta(2, { type: 'signature_delta', signature: 'c2lnLXR3bw==' }) +
  blockStop(2) +
  blockStart(3, { type: 'text', text: '' }) +
  delta(3, { type: 'text_delta', text: 'It’s **4**.' }) +
  blockStop(3) +
  stopWith('end_turn') +
  messageStop;

export const anthropicTool =
  start() +
  blockStart(0, { type: 'text', text: '' }) +
  delta(0, { type: 'text_delta', text: 'Checking the weather.' }) +
  blockStop(0) +
  blockStart(1, {
    type: 'tool_use',
    id: 'toolu_01',
    name: 'get_weather',
    input: {},
  }) +
  delta(1, { type: 'input_json_delta', partial_json: '' }) +
  delta(1, { type: 'input_json_delta', partial_json: '{"city":' }) +
  delta(1, { type: 'input_json_delta', partial_json: ' "Zürich"' }) +
  delta(1, { type: 'input_json_delta', partial_json: '}' }) +
  blockStop(1) +
  stopWith('tool_use') +
  messageStop;

/**
 * A reply with two calls: `get_weather`'s, as in `anthropicTool`, and a
 * second, `get_time`'s, which a chat with no such tool waits on.
 */
export const anthropicTwoTools =
  start() +
  blockStart(0, { type: 'text', text: '' }) +
  delta(0, { type: 'text_delta', text: 'Checking the weather.' }) +
  blockStop(0) +
  blockStart(1, {
    type: 'tool_use',
    id: 'toolu_01',
    name: 'get_weather',
    input: {},
  }) +
  delta(1, { type: 'input_json_delta', partial_json: '{"city": "Zürich"}' }) +
  blockStop(1) +
  blockStart(2, {
    type: 'tool_use',
    id: 'toolu_02',
    name: 'get_time',
    input: {},
  }) +
  delta(2, { type: 'input_json_delta', partial_json: '{}' }) +
  blockStop(2) +
  stopWith('tool_use') +
  messageStop;

export const anthropicCitations =
  start() +
  blockStart(0, {
    type: 'server_tool_use',
    id: 'srvtoolu_01',
    name: 'web_search',
    input: {},
  }) +
  delta(0, { type: 'input_json_delta', partial_json: '{"query": "bulma"}' }) +
  blockStop(0) +
  blockStart(1, {
    type: 'web_search_tool_result',
    tool_use_id: 'srvtoolu_01',
    content: [
      {
        type: 'web_search_result',
        title: 'Bulma',
        url: 'https://bulma.io/',
        encrypted_content: 'ZW5j',
        page_age: null,
      },
    ],
  }) +
  blockStop(1) +
  blockStart(2, { type: 'text', text: '' }) +
  delta(2, { type: 'text_delta', text: 'Bulma is a CSS framework.' }) +
  delta(2, {
    type: 'citations_delta',
    citation: {
      type: 'web_search_result_location',
      url: 'https://bulma.io/',
      title: 'Bulma',
      encrypted_index: 'aWR4',
      cited_text: 'Bulma is a free, open source CSS framework',
    },
  }) +
  blockStop(2) +
  blockStart(3, { type: 'text', text: '' }) +
  delta(3, { type: 'text_delta', text: ' The doc agrees.' }) +
  delta(3, {
    type: 'citations_delta',
    citation: {
      type: 'char_location',
      cited_text: 'Bulma is modular.',
      document_index: 0,
      document_title: 'Notes',
      start_char_index: 0,
      end_char_index: 17,
    },
  }) +
  blockStop(3) +
  stopWith('end_turn') +
  messageStop;

export const anthropicError =
  start() +
  blockStart(0, { type: 'text', text: '' }) +
  delta(0, { type: 'text_delta', text: 'Partial' }) +
  anthropic({
    type: 'error',
    error: { type: 'overloaded_error', message: 'Overloaded' },
  });

const chunk = (choices: unknown[], extra: Record<string, unknown> = {}) =>
  sse(undefined, {
    id: 'chatcmpl-1',
    object: 'chat.completion.chunk',
    created: 1764547200,
    model: 'gpt-x',
    choices,
    ...extra,
  });
const choice = (
  delta: Record<string, unknown>,
  finish_reason: string | null = null
) => ({
  index: 0,
  delta,
  logprobs: null,
  finish_reason,
});
const done = 'data: [DONE]\n\n';

export const openAIText =
  chunk([choice({ role: 'assistant', content: '' })]) +
  chunk([choice({ content: 'Hi' })]) +
  chunk([choice({ content: ' — ünïcode ✓' })]) +
  chunk([choice({}, 'stop')]) +
  chunk([], {
    usage: { prompt_tokens: 5, completion_tokens: 3, total_tokens: 8 },
  }) +
  done;

export const openAITools =
  chunk([choice({ role: 'assistant', content: null })]) +
  chunk([
    choice({
      tool_calls: [
        {
          index: 0,
          id: 'call_a',
          type: 'function',
          function: { name: 'get_weather', arguments: '' },
        },
      ],
    }),
  ]) +
  chunk([
    choice({
      tool_calls: [{ index: 0, function: { arguments: '{"city":"Oslo"' } }],
    }),
  ]) +
  chunk([
    choice({
      tool_calls: [
        {
          index: 1,
          id: 'call_b',
          type: 'function',
          function: { name: 'get_time', arguments: '{"zone":' },
        },
      ],
    }),
  ]) +
  chunk([
    choice({ tool_calls: [{ index: 0, function: { arguments: '}' } }] }),
  ]) +
  chunk([
    choice({ tool_calls: [{ index: 1, function: { arguments: '"CET"}' } }] }),
  ]) +
  chunk([choice({}, 'tool_calls')]) +
  done;

export const openAIReasoning =
  chunk([choice({ role: 'assistant', reasoning_content: 'Think' })]) +
  chunk([choice({ reasoning_content: 'ing.' })]) +
  chunk([choice({ content: 'Answer.' })]) +
  chunk([choice({}, 'stop')]) +
  done;

export const openAIRefusal =
  chunk([choice({ role: 'assistant', refusal: "I can't" })]) +
  chunk([choice({ refusal: ' help with that.' })]) +
  chunk([choice({}, 'stop')]) +
  done;

const ui = (data: Record<string, unknown>) => sse(undefined, data);

export const aiSdkFull =
  ui({ type: 'start', messageId: 'msg_ui' }) +
  ui({ type: 'start-step' }) +
  ui({ type: 'reasoning-start', id: 'r1' }) +
  ui({ type: 'reasoning-delta', id: 'r1', delta: 'Plan: look it up.' }) +
  ui({ type: 'reasoning-end', id: 'r1' }) +
  ui({ type: 'text-start', id: 't1' }) +
  ui({ type: 'text-delta', id: 't1', delta: 'Looking ' }) +
  ui({ type: 'text-delta', id: 't1', delta: 'that up…' }) +
  ui({ type: 'text-end', id: 't1' }) +
  ui({
    type: 'source-url',
    sourceId: 's1',
    url: 'https://bulma.io/',
    title: 'Bulma',
  }) +
  ui({
    type: 'source-document',
    sourceId: 's2',
    mediaType: 'application/pdf',
    title: 'Spec',
  }) +
  ui({
    type: 'file',
    url: 'https://example.com/chart.png',
    mediaType: 'image/png',
  }) +
  ui({
    type: 'data-tasks',
    id: 'tasks',
    data: [{ title: 'Read', done: false }],
  }) +
  ui({
    type: 'data-tasks',
    id: 'tasks',
    data: [{ title: 'Read', done: true }],
  }) +
  ui({ type: 'data-progress', data: 50, transient: true }) +
  ui({
    type: 'tool-input-start',
    toolCallId: 'call_1',
    toolName: 'deleteFile',
  }) +
  ui({
    type: 'tool-input-delta',
    toolCallId: 'call_1',
    inputTextDelta: '{"path":',
  }) +
  ui({
    type: 'tool-input-delta',
    toolCallId: 'call_1',
    inputTextDelta: '"a.txt"}',
  }) +
  ui({
    type: 'tool-input-available',
    toolCallId: 'call_1',
    toolName: 'deleteFile',
    input: { path: 'a.txt' },
  }) +
  ui({
    type: 'tool-approval-request',
    toolCallId: 'call_1',
    approvalId: 'appr_1',
    reason: 'Deletes a file',
    approvalDescriptor: { scope: 'files:delete' },
  }) +
  ui({ type: 'finish-step' }) +
  ui({ type: 'finish', finishReason: 'tool-calls' }) +
  done;

export const aiSdkOutputs =
  ui({ type: 'start' }) +
  ui({ type: 'start-step' }) +
  ui({ type: 'text-start', id: 'a' }) +
  ui({ type: 'text-delta', id: 'a', delta: 'Discarded' }) +
  ui({ type: 'text-end', id: 'a' }) +
  ui({ type: 'reset-step' }) +
  ui({
    type: 'tool-input-available',
    toolCallId: 'call_2',
    toolName: 'search',
    input: { q: 'x' },
    providerExecuted: true,
  }) +
  ui({
    type: 'tool-output-available',
    toolCallId: 'call_2',
    output: { hits: 3 },
  }) +
  ui({
    type: 'tool-input-start',
    toolCallId: 'call_3',
    toolName: 'mail',
    dynamic: true,
  }) +
  ui({
    type: 'tool-input-available',
    toolCallId: 'call_3',
    toolName: 'mail',
    input: {},
  }) +
  ui({
    type: 'tool-output-error',
    toolCallId: 'call_3',
    errorText: 'No server',
  }) +
  ui({ type: 'finish-step' }) +
  ui({ type: 'start-step' }) +
  ui({ type: 'text-start', id: 'b' }) +
  ui({ type: 'text-delta', id: 'b', delta: 'Done.' }) +
  ui({ type: 'text-end', id: 'b' }) +
  ui({ type: 'finish' }) +
  done;

export const plainText = 'Plain text, with a split “quote” and 🎉 emoji.';
