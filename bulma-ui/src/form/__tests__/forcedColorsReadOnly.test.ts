import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const readScss = (file: string) =>
  readFileSync(resolve(__dirname, '../../scss/form', file), 'utf8');

describe('forced-colors focus outline for aria-readonly pickers', () => {
  it('matches both [readonly] and [aria-readonly="true"] on single fields', () => {
    const css = readScss('_input-textarea.scss');
    expect(css).toContain(
      '.#{iv.$class-prefix}input:is([readonly], [aria-readonly="true"])'
    );
    expect(css).toContain(
      '.#{iv.$class-prefix}textarea:is([readonly], [aria-readonly="true"])'
    );
    // Keep taginput inner input outline suppressed under both attributes.
    expect(css).toMatch(/taginput[\s\S]*\[aria-readonly="true"\]/);
  });

  it('matches both [readonly] and [aria-readonly] on range picker fields', () => {
    const css = readScss('_daterangeinput.scss');
    expect(css).toContain('daterangeinput-input:is(');
    expect(css).toContain("[aria-readonly='true']");
  });
});
