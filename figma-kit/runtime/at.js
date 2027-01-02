// use_figma: where the variants of these sets are, for `node kit.mjs at '<result>'`. First: const SETS = ['28:1037'];
// The places stand in the order of the variants' names from A to Z, which keeps the result short.
const out = {};
for (const id of SETS) {
  const s = await figma.getNodeByIdAsync(id);
  out[s.name] = {
    size: [s.width, s.height],
    at: [...s.children]
      .sort((a, b) => (a.name < b.name ? -1 : 1))
      .map(c => `${c.x},${c.y}`)
      .join(' '),
  };
}
return out;
