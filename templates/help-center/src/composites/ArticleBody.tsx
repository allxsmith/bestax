import { Content, Paragraph } from '@allxsmith/bestax-bulma';
import { Callout, DocHeading, DocTable } from '../blocks/doc-parts';
import type { Article, Piece } from '../content';

function PieceView({ piece }: { piece: Piece }) {
  switch (piece.kind) {
    case 'text':
      return <Paragraph mb="4">{piece.text}</Paragraph>;
    case 'note':
      return <Callout>{piece.text}</Callout>;
    case 'table':
      return (
        <DocTable
          label={piece.label}
          columns={piece.columns}
          rows={piece.rows}
        />
      );
    case 'list':
    case 'steps': {
      const items = piece.items.map(item => <li key={item}>{item}</li>);
      return (
        <Content>
          {piece.kind === 'steps' ? <ol>{items}</ol> : <ul>{items}</ul>}
        </Content>
      );
    }
  }
}

/** An article's parts, under headings the contents beside it link to. */
export function ArticleBody({ article }: { article: Article }) {
  return (
    <>
      {article.parts.map(part => (
        <section key={part.id} aria-labelledby={part.id}>
          <DocHeading id={part.id}>{part.title}</DocHeading>
          {part.pieces.map((piece, at) => (
            <PieceView key={at} piece={piece} />
          ))}
        </section>
      ))}
    </>
  );
}
