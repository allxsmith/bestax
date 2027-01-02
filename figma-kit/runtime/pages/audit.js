// use_figma, reads only: compares every component set and docs frame with the repo's records.
// Set first: const SETS = '…'; the output of
//   node -e "const fs=require('fs');console.log(fs.readdirSync('registry').filter(f=>f.endsWith('.set.json')&&!/^(template-|Patterns)/.test(f)).flatMap(f=>{const r=JSON.parse(fs.readFileSync('registry/'+f)),p=JSON.parse(fs.readFileSync('out/'+f.slice(0,-9)+'/payload.json'));return p.sets.map(s=>r.sets[s.name]+'='+s.variants.length)}).join(' '))"
const want = new Map(SETS.split(' ').map(s => s.split('='))),
  bad = [],
  loose = [];
let sets = 0,
  variants = 0,
  props = 0;
const P = [...figma.root.children],
  at = n => P.findIndex(p => p.name === n);
for (const page of P.slice(
  at('--- ELEMENTS ---') + 1,
  at('--- PATTERNS ---')
)) {
  if (page.name.startsWith('---')) continue;
  await figma.setCurrentPageAsync(page);
  for (const x of page.children) {
    if (!/^COMPONENT/.test(x.type)) {
      if (x.name !== 'Docs' && !x.name.startsWith('Label / '))
        loose.push([page.name, x.id, x.name]);
      continue;
    } // such as the rest of a run that broke off
    const n = want.get(x.id);
    if (!n) {
      loose.push([page.name, x.id, x.name]);
      continue;
    }
    want.delete(x.id);
    sets++;
    const c = x.type === 'COMPONENT' ? 1 : x.children.length;
    variants += c;
    if (c !== +n) bad.push(`${x.name}: ${c} variants instead of ${n}`);
    if (!x.description) bad.push(x.name + ': no description');
    if (!x.documentationLinks?.some(l => /bestax\.io/.test(l.uri)))
      bad.push(x.name + ': no link');
    try {
      props += Object.keys(x.componentPropertyDefinitions).length;
    } catch (e) {
      bad.push(x.name + ': ' + e.message);
    }
    if (
      x.type === 'COMPONENT_SET' &&
      new Set(x.children.map(v => v.name.split(', ').sort().join())).size !== c
    )
      bad.push(x.name + ': two equal variants');
  }
  const d = page.children.filter(
    x => x.type === 'FRAME' && x.name === 'Docs'
  ).length;
  if (d !== 1) bad.push(`${page.name}: ${d} docs frames`);
}
return { sets, variants, props, missing: [...want.keys()], loose, bad };
