import type { ReactNode } from 'react';
import { ChatEntry, FileCard } from '@allxsmith/bestax-ai';
import {
  Avatar,
  Block,
  Button,
  Buttons,
  Flex,
  Icon,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { SourceList, fileIcon } from '../blocks/chat-demo';

/**
 * A step's picture, built from the parts the demo uses. It shows what the
 * step's words say, so a screen reader skips it, and nothing in it takes
 * focus.
 */
function Picture({ children }: { children: ReactNode }) {
  return (
    <Block mb="0" aria-hidden="true">
      {children}
    </Block>
  );
}

const DOCS = [
  { name: 'Staff handbook.pdf', size: 2_400_000 },
  { name: 'Returns policy.pdf', size: 310_000 },
  { name: 'Spring sale plan.docx', size: 31_000, progress: 70 },
];

/** Adding docs: three file cards, the last still uploading. */
export function AddDocsPicture() {
  return (
    <Picture>
      {DOCS.map(({ progress, ...file }) => (
        <FileCard
          key={file.name}
          file={file}
          icon={<Icon name={fileIcon(file.name)} />}
          isUploading={progress !== undefined}
          progress={progress}
          mb="2"
        />
      ))}
    </Picture>
  );
}

/** Asking: a question in its bubble, and the start of the answer. */
export function AskPicture() {
  return (
    <Picture>
      <ChatEntry sender="user">What's our e-bike return window?</ChatEntry>
      <Flex alignItems="center" gap="2" mt="3">
        <Avatar
          icon={<Icon name="compass" />}
          color="primary"
          size={32}
          alt=""
        />
        <Span textSize="7">
          Within <Strong>30 days</Strong> of pickup, as long as…
        </Span>
      </Flex>
    </Picture>
  );
}

/** Sharing: an answer's source, and what can be done with it. */
export function SharePicture() {
  return (
    <Picture>
      <SourceList sources={[{ title: 'Returns policy.pdf', page: 2 }]} />
      <Buttons mt="3" mb="0">
        <Button as="span" size="small">
          <Icon name="copy" />
          <span>Copy</span>
        </Button>
        <Button as="span" size="small" color="primary">
          <Icon name="paper-plane" />
          <span>Send it</span>
        </Button>
      </Buttons>
    </Picture>
  );
}
