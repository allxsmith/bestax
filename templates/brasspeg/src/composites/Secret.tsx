/**
 * A password on show: its digits and symbols in colors of their own, and a
 * place to break after each hyphen. A screen reader gets it in one piece.
 */
export function Secret({ value }: { value: string }) {
  return (
    <span className="secret">
      <span className="is-sr-only">{value}</span>
      <span aria-hidden="true">
        {value.split(/(?<=-)/).map((part, at) => (
          <span key={at}>
            {[...part.matchAll(/\d+|[a-z]+|[^a-z\d]+/gi)].map(
              ([run], index) => (
                <span
                  key={index}
                  className={
                    /^\d/.test(run)
                      ? 'is-digit'
                      : /^[a-z]/i.test(run)
                        ? undefined
                        : 'is-symbol'
                  }
                >
                  {run}
                </span>
              )
            )}
            <wbr />
          </span>
        ))}
      </span>
    </span>
  );
}
