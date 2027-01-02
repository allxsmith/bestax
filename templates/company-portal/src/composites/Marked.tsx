import type { ReactNode } from 'react';
import { Content } from '@allxsmith/bestax-bulma';

/** `**bold**` and `_italic_` inside a line. Anything else is plain text. */
function inline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*\n]+\*\*|(?<![\p{L}\p{N}])_[^_\n]+_(?![\p{L}\p{N}]))/u)
    .map((part, index) => {
      if (/^\*\*[^*]+\*\*$/.test(part))
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      if (/^_[^_]+_$/.test(part))
        return <em key={index}>{part.slice(1, -1)}</em>;
      return part;
    });
}

/** A post's text, from the few marks the editor writes. */
export function Marked({ text }: { text: string }) {
  // A blank line starts a new block, and so does a list's first and last line.
  const blocks: string[][] = [];
  let isNew = true;
  for (const line of text.trim().split('\n')) {
    const last = blocks.at(-1);
    const isItem = line.startsWith('- ');
    if (!line.trim()) isNew = true;
    else if (!isNew && last && last[0]!.startsWith('- ') === isItem)
      last.push(line);
    else {
      blocks.push([line]);
      isNew = false;
    }
  }
  return (
    <Content className="marked">
      {blocks.map((lines, index) => {
        if (lines[0]!.startsWith('- '))
          return (
            <ul key={index}>
              {lines.map((line, item) => (
                <li key={item}>{inline(line.slice(2))}</li>
              ))}
            </ul>
          );
        return (
          <p key={index}>
            {lines.map((line, item) => (
              <span key={item}>
                {item > 0 && <br />}
                {inline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </Content>
  );
}
