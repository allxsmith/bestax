import { useFind } from './hooks';

/** One way to write an apostrophe, so a typed one finds a printed one. */
const plain = (text: string) => text.toLowerCase().replaceAll('’', "'");

/** Text, with every place the word being looked for turns up marked. */
export function Hit({ children }: { children: string }) {
  const word = plain(useFind());
  if (!word) return children;
  const text = plain(children);
  const parts = [];
  let from = 0;
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, from)) {
    parts.push(
      children.slice(from, at),
      <mark key={at}>{children.slice(at, at + word.length)}</mark>
    );
    from = at + word.length;
  }
  return [...parts, children.slice(from)];
}
