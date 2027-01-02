// Wraps JSON in an SVG <text> so Figma's upload_assets tool can carry it:
// node lib/payload.mjs <in.json> <out.svg>
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
export const toSvg = json => {
  // ASCII only, and no run of spaces, which an SVG text node collapses
  const s = JSON.stringify(json)
    .replace(
      /[\u007f-\uffff]/g,
      c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')
    )
    .replace(/ {2,}/g, m => '\\u0020'.repeat(m.length))
    .replace(/" /g, '"\\u0020')
    .replace(/ "/g, '\\u0020"');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="20"><text x="0" y="10" font-family="Inter" font-size="10">${s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text></svg>`;
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , i, o] = process.argv;
  const svg = toSvg(JSON.parse(readFileSync(i, 'utf8')));
  writeFileSync(o, svg);
  console.log(basename(o), svg.length);
}
