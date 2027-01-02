/** A sentence that wraps between words, and never at the hyphen in one. */
export const Whole = ({ children }: { children: string }) =>
  children.split(/(\S+-\S+)/).map((piece, at) =>
    at % 2 ? (
      <span key={at} className="is-whole">
        {piece}
      </span>
    ) : (
      piece
    )
  );
