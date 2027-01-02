// The key cabinet: the oxblood board, its rails, and a key on each peg with a
// tag for every login that hangs on it.
import type { HTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import type { KeyShape } from '../vault';
import { Key, type Metal } from './Key';
import { capitalized, inWords, plural } from './words';

/** A panel of the board. It's dark in both schemes, so it says so itself. */
export function Board({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-theme="dark"
      className={className ? `board ${className}` : 'board'}
      {...props}
    />
  );
}

/** A row of pegs, under a heading. */
export function Rail({
  title,
  isSmall = false,
  children,
}: {
  title: string;
  /** More of them to a row, for the keys with nothing wrong. */
  isSmall?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rail">
      <h2 className="rail-title">{title}</h2>
      <ul className={isSmall ? 'pegs is-small-pegs' : 'pegs'}>{children}</ul>
    </section>
  );
}

export const cutWords = (cuts: number) =>
  `${capitalized(inWords(cuts))} ${plural(cuts, 'cut')}`;

export interface TagOnKey {
  id: string;
  name: string;
  /** Where its tag leads. Left out, it's a plain tag. */
  to?: string;
}

/** What hangs on a peg: the key, its tags, and why it needs sorting out. */
export function Hung({
  shape,
  metal,
  tags,
  why,
  length = '9.375rem',
}: {
  shape: KeyShape;
  metal?: Metal;
  tags: TagOnKey[];
  why?: string;
  length?: string;
}) {
  return (
    <>
      <span className="is-sr-only">A key with {inWords(shape.cuts)} cuts:</span>
      <span className="peg-pin" aria-hidden="true" />
      <Key shape={shape} metal={metal} length={length} className="is-hanging" />
      <Key
        shape={shape}
        metal={metal}
        length="8.625rem"
        isFlat
        className="is-lying"
      />
      <div className="peg-words">
        <ul className="key-tags">
          {tags.map(({ id, name, to }) => (
            <li key={id}>
              {to ? (
                <Link to={to} className="key-tag">
                  {name}
                </Link>
              ) : (
                <span className="key-tag">{name}</span>
              )}
            </li>
          ))}
        </ul>
        {why && <p className="peg-why">{why}</p>}
      </div>
    </>
  );
}

/** A peg on a rail. Wide, it has room for two tags side by side. */
export function Peg({
  isWide = false,
  ...hung
}: Parameters<typeof Hung>[0] & { isWide?: boolean }) {
  return (
    <li className={isWide ? 'peg is-wide-peg' : 'peg'}>
      <Hung {...hung} />
    </li>
  );
}
