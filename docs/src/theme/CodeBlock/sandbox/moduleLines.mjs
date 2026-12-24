/**
 * An import statement, in any of its forms (`import x from`, `import {`,
 * `import * as`, `import 'sheet.css'`, `import type`), or an `export default`.
 * Each keyword has to be a word of its own, so a line that starts with a name
 * such as `imports:` or `important` is code, and so is a dynamic `import(…)`
 * (#2652).
 */
const IMPORT_LINE = /^import(?=$|[\s{*'"/])/;
const EXPORT_DEFAULT_LINE = /^export\s+default\b/;
const MODULE_LINE = /^(?:import(?=$|[\s{*'"/])|export\s+default\b)/;

/**
 * Whether a line of a live example is one the live editor drops: an import
 * statement or an `export default`. The docs' fence type-check and ESLint pass
 * read a fence with it too.
 *
 * @param {string} line
 * @returns {boolean}
 */
export function isModuleLine(line) {
  return MODULE_LINE.test(line.trim());
}

/**
 * Which lines of a fence are dropped: `export default` anywhere, and `import`
 * lines only in the fence's head (before its first line of code, skipping blank
 * lines and comments) so an `import` inside a template literal stays intact
 * (#2673).
 *
 * @param {string[]} lines
 * @returns {boolean[]}
 */
export function moduleLineMask(lines) {
  let inHead = true;
  let inBlockComment = false;
  return lines.map(line => {
    const trimmed = line.trim();
    if (EXPORT_DEFAULT_LINE.test(trimmed)) return true;
    if (!inHead) return false;
    if (inBlockComment) {
      if (trimmed.includes('*/')) inBlockComment = false;
      return false;
    }
    if (!trimmed || trimmed.startsWith('//')) return false;
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlockComment = true;
      return false;
    }
    if (IMPORT_LINE.test(trimmed)) return true;
    inHead = false;
    return false;
  });
}

/**
 * Drops import lines from a fence's head and `export default` lines from a live
 * example.
 *
 * The live editor evaluates an example with the library already in scope, so
 * these lines would be syntax errors there. The sandbox converter starts from
 * the same stripped text and writes its own imports, which keeps the two
 * readings of an example identical. One line at a time, so a multi-line
 * import would leave its tail behind; no example uses one.
 *
 * @param {string} code
 * @returns {string}
 */
export function stripModuleLines(code) {
  const lines = code.split('\n');
  const dropped = moduleLineMask(lines);
  return lines.filter((_, i) => !dropped[i]).join('\n');
}

/**
 * The stylesheets an example imports for their effect, such as
 * `import '@allxsmith/bestax-bulma/versions/bestax-prefixed.css';`, in the
 * order it imports them. Read one line at a time, as `stripModuleLines` drops
 * them, and a comment after the import is allowed.
 *
 * @param {string} code
 * @returns {string[]}
 */
export function importedStylesheets(code) {
  const sheets = [];
  for (const line of code.split('\n')) {
    const match = line
      .trim()
      .match(/^import\s+(['"])([^'"]+\.css)\1\s*;?\s*(?:\/\/.*)?$/);
    if (match && !sheets.includes(match[2])) sheets.push(match[2]);
  }
  return sheets;
}
