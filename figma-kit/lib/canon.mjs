/** A drawn tree with names in place of this payload's own variable numbers, so two payloads can be compared. */
export function canon(P) {
  const v = i => (typeof i === 'number' ? (P.vars[i] ?? i) : i),
    t = x =>
      typeof x === 'number'
        ? (P.dims?.[x] ?? x)
        : x && typeof x === 'object'
          ? Array.isArray(x)
            ? x.map(t)
            : Object.fromEntries(Object.entries(x).map(([k, y]) => [k, t(y)]))
          : x;
  const go = n =>
    Array.isArray(n)
      ? n.map(go)
      : n && typeof n === 'object'
        ? Object.fromEntries(
            Object.entries(n).map(([k, x]) => [
              k,
              k === 'tv'
                ? t(x)
                : k === 'bg' || k === 'ink' || k === 'c' || k === 'dc'
                  ? typeof x === 'number'
                    ? v(x)
                    : go(x)
                  : k === 'oc'
                    ? x.map(([a, c]) => [a, v(c)])
                    : k === 'inks'
                      ? x.map(([h, r, i]) => [h, r, v(i)])
                      : k === 'gr'
                        ? x.map(g => ({
                            ...g,
                            s: g.s.map(([p, i]) => [p, v(i)]),
                          }))
                        : k === 'set'
                          ? x + '@' + (P.deps[x] ?? P.ids[x] ?? '')
                          : k === 'img'
                            ? x + '@' + P.images[x]
                            : go(x),
            ])
          )
        : n;
  return n => JSON.stringify(go(n));
}
