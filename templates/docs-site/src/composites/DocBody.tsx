import { CodeBlock, Content, Paragraph } from '@allxsmith/bestax-bulma';
import {
  Callout,
  CodeTabs,
  DocHeading,
  DocTable,
  FieldList,
} from '../blocks/doc-parts';
import type { Doc, Piece } from '../content';
import { WaitChart } from './WaitChart';
import { Words } from './Words';

function PieceView({ piece }: { piece: Piece }) {
  switch (piece.kind) {
    case 'text':
      return (
        <Paragraph mb="4">
          <Words text={piece.text} />
        </Paragraph>
      );
    case 'list': {
      const items = piece.items.map(item => (
        <li key={item}>
          <Words text={item} />
        </li>
      ));
      return (
        <Content>{piece.ordered ? <ol>{items}</ol> : <ul>{items}</ul>}</Content>
      );
    }
    case 'code':
      return (
        <CodeBlock
          title={piece.title}
          language={piece.language}
          code={piece.code}
          mb="5"
        />
      );
    case 'tabs':
      return (
        <CodeTabs samples={piece.samples} showLineNumbers={piece.numbers} />
      );
    case 'callout':
      return (
        <Callout kind={piece.tone}>
          <Words text={piece.text} />
        </Callout>
      );
    case 'table':
      return (
        <DocTable
          label={piece.label}
          columns={piece.columns}
          rows={piece.rows.map(row =>
            row.map(cell => <Words key={cell} text={cell} />)
          )}
        />
      );
    case 'fields':
      return (
        <FieldList
          fields={piece.fields.map(field => ({
            ...field,
            text: <Words text={field.text} />,
          }))}
        />
      );
    case 'chart':
      return <WaitChart />;
  }
}

/** A page's parts, each under a heading the contents beside it link to. */
export function DocBody({ doc }: { doc: Doc }) {
  return (
    <>
      {doc.parts.map(part => (
        <section key={part.id} aria-labelledby={part.id}>
          <DocHeading id={part.id} level={part.level ?? 2}>
            {part.title}
          </DocHeading>
          {part.pieces.map((piece, at) => (
            <PieceView key={at} piece={piece} />
          ))}
        </section>
      ))}
    </>
  );
}
