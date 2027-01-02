// use_figma: keeps the pickers of Figma to what a designer chooses from. The colors and sizes that belong to one component or
// to one template lose their scopes: they stay tied where they are and no longer stand beside the general ones. Primitives
// and the templates' colors also stay out of the published library. Every text style gets a line on its size and its code.
// Safe to run again.
const cols = await figma.variables.getLocalVariableCollectionsAsync(),
  vars = await figma.variables.getLocalVariablesAsync(),
  name = Object.fromEntries(cols.map(c => [c.id, c.name])),
  out = { scopes: 0, collections: [], styles: 0 };
for (const v of vars)
  if (
    v.scopes.length &&
    (name[v.variableCollectionId] === 'Templates' ||
      v.name.startsWith('component/'))
  ) {
    v.scopes = [];
    out.scopes++;
  }
for (const c of cols)
  if (['Primitives', 'Templates'].includes(c.name) && !c.hiddenFromPublishing) {
    c.hiddenFromPublishing = true;
    out.collections.push(c.name);
  }
for (const s of await figma.getLocalTextStylesAsync()) {
  const [group, a, b] = s.name.split('/'),
    size = `${s.fontSize} px`,
    code = {
      Title: () =>
        `The heading of a page or a part of it. In code: <Title size="${a.slice(3)}">.`,
      Subtitle: () =>
        `The line under a title. In code: <SubTitle size="${a.slice(3)}">.`,
      Text: () =>
        `Text at any place. In code: textSize="${a.slice(5)}" and textWeight="${b}".`,
      Code: () => 'Code in a line or a block. In code: <Code> and <Pre>.',
    }[group];
  if (!code) continue;
  const text = `${size}. ${code()}`;
  if (s.description !== text) {
    s.description = text;
    out.styles++;
  }
}
return out;
