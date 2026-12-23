import { Markdown } from '@allxsmith/bestax-ai';
import {
  Button,
  CodeBlock,
  Icon,
  Image,
  Modal,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import type { FileExcerpt } from '../chat/files.ts';

/**
 * A file from a chat, opened over the page: the part Skimstone read, as
 * text or as the picture it is, or one attached in the visit, to download
 * too. A real app shows the stored file here.
 */
export function FilePreview({
  name,
  file,
  onClose,
}: {
  name: string;
  file: FileExcerpt;
  onClose: () => void;
}) {
  return (
    <Modal
      isActive
      onClose={onClose}
      modalCardTitle={name}
      type="card"
      portal
      modalCardFoot={
        file.url && (
          <Button as="a" href={file.url} download={name}>
            <Icon name="download" />
            <span>Download</span>
          </Button>
        )
      }
    >
      <Paragraph textSize="7" textColor="grey" mb="4">
        {file.note}
      </Paragraph>
      {file.image && (
        <Image
          as="div"
          src={file.image.src}
          alt={file.image.alt}
          size={file.url ? undefined : '4by3'}
        />
      )}
      {file.text && <Markdown content={file.text} topHeadingAs="h3" />}
      {file.code && <CodeBlock code={file.code} wrap />}
    </Modal>
  );
}
