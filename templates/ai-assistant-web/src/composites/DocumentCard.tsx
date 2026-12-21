import { FileCard } from '@allxsmith/bestax-ai';
import { Flex, Icon, Tag } from '@allxsmith/bestax-bulma';
import type { DocumentData } from '../chat/parts.ts';

/**
 * A document a reply wrote: its file as a card that opens it in the side
 * panel, with which version it is once the chat has changed it.
 */
export function DocumentCard({
  document,
  showing,
  onOpen,
}: {
  document: DocumentData;
  /** Whether the side panel shows it now. */
  showing: boolean;
  /** Opens it beside the chat. Left out where there is no panel to open. */
  onOpen?: () => void;
}) {
  const name = document.path.split('/').pop() ?? document.path;
  const versions = document.versions.length;
  const latest = document.versions[versions - 1] ?? '';
  return (
    <Flex alignItems="center" gap="2" flexWrap="wrap" my="3">
      <FileCard
        file={{
          name,
          size: new Blob([latest]).size,
          mediaType: 'text/markdown',
        }}
        icon={<Icon name="file-lines" />}
        onOpen={onOpen}
      />
      {versions > 1 && <Tag mb="0">Version {versions}</Tag>}
      {showing && (
        <Tag color="primary" isLight mb="0">
          <Icon name="table-columns" size="small" />
          <span>Open beside the chat</span>
        </Tag>
      )}
    </Flex>
  );
}
