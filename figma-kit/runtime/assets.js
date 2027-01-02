// What the Assets panel and the properties panel say about each component: its description, the icons a swap offers first,
// and the components that fit a slot. `node kit.mjs assets` writes this with ABOUT = { set id: [description, { slot: [set ids] }] }
// and FIRST = [icon ids] on top, in as many files as it takes: out/assets-1.paste.js and on.
const T0 = Date.now();
const keys = new Map(),
  out = { done: 0, left: [], missing: [] };
const known = async id => {
  if (!keys.has(id)) {
    const n = await figma.getNodeByIdAsync(id);
    keys.set(id, n && { type: n.type, key: n.key });
  }
  return keys.get(id);
};
const offer = async ids => (await Promise.all(ids.map(known))).filter(Boolean),
  icons = await offer(FIRST);
for (const [id, [text, slots]] of Object.entries(ABOUT)) {
  if (Date.now() - T0 > 55e3) {
    out.left.push(id);
    continue;
  }
  const s = await figma.getNodeByIdAsync(id);
  if (!s) {
    out.missing.push(id);
    continue;
  }
  if (s.descriptionMarkdown !== text) s.descriptionMarkdown = text;
  for (const [key, d] of Object.entries(s.componentPropertyDefinitions)) {
    const name = key.split('#')[0];
    if (d.type === 'INSTANCE_SWAP')
      s.editComponentProperty(key, { preferredValues: icons });
    if (d.type === 'SLOT' && slots?.[name])
      s.editComponentProperty(key, {
        preferredValues: await offer(slots[name]),
      });
  }
  out.done++;
}
out.icons = icons.length;
return out;
