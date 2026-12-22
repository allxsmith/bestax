// A list of documents: a tile for the kind of file, its name, a short line
// about it, a status where it has one, and the button that downloads or opens
// it. A button's name carries its document's, so a list of them reads apart.
import { useId, type ReactNode } from 'react';
import {
  Block,
  Box,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './doc-list.css';

export type DocKind = 'pdf' | 'doc' | 'sheet' | 'link';

interface DocWords {
  /** The document's name, and what its button is named after. */
  name: string;
  /** A short line under the name: "PDF, 2 pages", "Approved Sep 15". */
  meta?: ReactNode;
  /** A file downloads. A `link` opens, as a page or a form online does. */
  kind: DocKind;
  /** Where it stands, such as a draft. */
  status?: { label: string; color: 'success' | 'warning' | 'danger' | 'info' };
}

/** A document, with an address or something for its button to do. */
export type DocItem = DocWords &
  (
    | {
        /**
         * Where the file or the page is. A browser downloads only from the
         * site's own address: a file elsewhere opens, unless its server sends
         * it as an attachment.
         */
        href: string;
        onOpen?: never;
      }
    | {
        /** What the button does, for a file the page makes itself. */
        onOpen: () => void;
        href?: never;
      }
  );

export interface DocListProps {
  documents: DocItem[];
  heading?: ReactNode;
  /** The heading's level, under the page's own `h1`. */
  level?: 'h2' | 'h3';
  /** The list's name for a screen reader, when it has no `heading`. */
  label?: string;
  /** A Box, a plain border, or nothing round the list. */
  surface?: 'box' | 'bordered' | 'bare';
}

const ICONS: Record<DocKind, string> = {
  pdf: 'file-pdf',
  doc: 'file-lines',
  sheet: 'file-excel',
  link: 'link',
};

function Row({ name, meta, kind, href, onOpen, status }: DocItem) {
  const opens = kind === 'link';
  const button = {
    'aria-label': `${opens ? 'Open' : 'Download'} ${name}`,
    icon: <Icon name={opens ? 'arrow-up-right-from-square' : 'download'} />,
    color: 'ghost',
  } as const;
  return (
    <li>
      <Flex alignItems="center" gap="1.5">
        <Flex
          className="doc-list-tile"
          alignItems="center"
          justifyContent="center"
          aria-hidden="true"
        >
          <Icon name={ICONS[kind]} textColor="grey" />
        </Flex>
        <div className="doc-list-words">
          <Block className="doc-list-name" mb="0">
            <Paragraph textWeight="medium">{name}</Paragraph>
            {meta && (
              <Paragraph textSize="7" textColor="grey">
                {meta}
              </Paragraph>
            )}
          </Block>
          {status && (
            <Tag
              isRounded
              backgroundColor={status.color}
              backgroundColorShade="soft"
            >
              <Span textColor={status.color} colorShade="on-scheme">
                {status.label}
              </Span>
            </Tag>
          )}
        </div>
        {href !== undefined ? (
          <IconButton
            {...button}
            as="a"
            href={href}
            download={opens ? undefined : true}
          />
        ) : (
          // A button with no type would send a form the list sits in.
          <IconButton {...button} type="button" onClick={onOpen} />
        )}
      </Flex>
    </li>
  );
}

export function DocList({
  documents,
  heading,
  level = 'h2',
  label,
  surface = 'box',
}: DocListProps) {
  const id = useId();
  const content = (
    <>
      {heading && (
        <Title as={level} id={id} textSize="5" mb="4">
          {heading}
        </Title>
      )}
      <ul
        // Safari drops a list's role with its markers.
        role="list"
        className="doc-list"
        aria-label={heading ? undefined : label}
        aria-labelledby={heading ? id : undefined}
      >
        {documents.map(document => (
          <Row key={document.name} {...document} />
        ))}
      </ul>
    </>
  );
  if (surface === 'box') return <Box mb="0">{content}</Box>;
  if (surface === 'bare') return <Block mb="0">{content}</Block>;
  return (
    <Block className="doc-list-frame" mb="0" p="4">
      {content}
    </Block>
  );
}
