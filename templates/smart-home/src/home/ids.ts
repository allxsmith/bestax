/** An id of its own. `crypto.randomUUID` is missing from a page a home serves over plain http. */
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(3)), number =>
    number.toString(36)
  ).join('-');
