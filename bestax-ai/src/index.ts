// @allxsmith/bestax-ai: components for AI app interfaces, built on
// bestax-bulma. Everything exported here is public.

export * from './ai/ChatEntry';
export * from './ai/ChatThread';
export * from './ai/Composer';
export * from './ai/FileCard';
export * from './ai/Markdown';
export * from './ai/ThinkingMark';

// The chat data layer: the hooks, the adapters for your route's wire
// format, and the scripted stream that runs a chat with no server.
export { useChat } from './ai/useChat';
export type {
  ChatInput,
  ChatStatus,
  ChatToolConfig,
  ChatToolDecision,
  ChatUploadedFile,
  UseChatOptions,
  UseChatResult,
} from './ai/useChat';
export { useConvos } from './ai/useConvos';
export type {
  ChatConversation,
  ChatConversationInit,
  UseConvosOptions,
  UseConvosResult,
} from './ai/useConvos';
export { anthropicAdapter, ANTHROPIC_BLOCK } from './ai/chat/anthropic';
export type {
  AnthropicAdapterOptions,
  AnthropicMessageParam,
} from './ai/chat/anthropic';
export { openAIAdapter } from './ai/chat/openai';
export type {
  OpenAIAdapterOptions,
  OpenAIMessageParam,
} from './ai/chat/openai';
export { aiSdkAdapter } from './ai/chat/aiSdk';
export type { AiSdkAdapterOptions, AiSdkUIMessage } from './ai/chat/aiSdk';
export { sseAdapter, textAdapter } from './ai/chat/text';
export type {
  PlainMessage,
  SseAdapterOptions,
  TextAdapterOptions,
} from './ai/chat/text';
export { createScriptedResponse, scriptedAdapter } from './ai/chat/scripted';
export type {
  ScriptedAdapterOptions,
  ScriptedChunk,
  ScriptedEvent,
  ScriptedResponseOptions,
} from './ai/chat/scripted';
export { ChatError } from './ai/chat/util';
export type { ChatRouteOptions } from './ai/chat/util';
export type {
  ChatAdapter,
  ChatDataPart,
  ChatFilePart,
  ChatFinishReason,
  ChatMessage,
  ChatMessageError,
  ChatMessageStatus,
  ChatPart,
  ChatPartBase,
  ChatReasoningPart,
  ChatRequestContext,
  ChatRole,
  ChatSourcePart,
  ChatStepPart,
  ChatStreamEvent,
  ChatStreamParser,
  ChatTextPart,
  ChatToolApproval,
  ChatToolCallPart,
  ChatTrigger,
  ChatUpdate,
} from './ai/chat/types';
