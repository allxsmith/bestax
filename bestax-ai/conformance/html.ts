/**
 * Writes the parse tree as HTML in the shape the CommonMark spec's examples
 * expect, so the conformance check can compare the parser with them. It's a
 * test tool and never ships: Markdown renders React elements, and escapes
 * the raw HTML this writes through as written. What the check compares is
 * the parse, which is the same either way.
 */
import type { MdBlock, MdInline } from '../src/internal/markdown/ast';
import { encodeUrl } from '../src/internal/markdown/syntax';
import { plainText } from '../src/internal/markdown/inlines';

const escape = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function inline(nodes: MdInline[]): string {
  let out = '';
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
        out += escape(node.value);
        break;
      case 'softbreak':
        out += '\n';
        break;
      case 'hardbreak':
        out += '<br />\n';
        break;
      case 'code':
        out += `<code>${escape(node.value)}</code>`;
        break;
      case 'html':
        out += node.value;
        break;
      case 'emphasis':
        out += `<em>${inline(node.children)}</em>`;
        break;
      case 'strong':
        out += `<strong>${inline(node.children)}</strong>`;
        break;
      case 'delete':
        out += `<del>${inline(node.children)}</del>`;
        break;
      case 'link': {
        const title =
          node.title !== null ? ` title="${escape(node.title)}"` : '';
        out += `<a href="${escape(encodeUrl(node.url))}"${title}>${inline(node.children)}</a>`;
        break;
      }
      case 'image': {
        const title =
          node.title !== null ? ` title="${escape(node.title)}"` : '';
        out += `<img src="${escape(encodeUrl(node.url))}" alt="${escape(plainText(node.children))}"${title} />`;
        break;
      }
    }
  }
  return out;
}

class Writer {
  out = '';
  /** Starts a new line unless the output is at the start of one already. */
  cr(): void {
    if (this.out !== '' && !this.out.endsWith('\n')) this.out += '\n';
  }
  blocks(blocks: MdBlock[], tight = false): void {
    for (const block of blocks) this.block(block, tight);
  }
  block(block: MdBlock, tight: boolean): void {
    switch (block.type) {
      case 'paragraph':
        if (tight) {
          this.out += inline(block.children);
        } else {
          this.cr();
          this.out += `<p>${inline(block.children)}</p>`;
          this.cr();
        }
        break;
      case 'heading':
        this.cr();
        this.out += `<h${block.level}>${inline(block.children)}</h${block.level}>`;
        this.cr();
        break;
      case 'thematicBreak':
        this.cr();
        this.out += '<hr />';
        this.cr();
        break;
      case 'code': {
        this.cr();
        const language = block.language
          ? ` class="language-${escape(block.language)}"`
          : '';
        this.out += `<pre><code${language}>${escape(block.value)}</code></pre>`;
        this.cr();
        break;
      }
      case 'html':
        this.cr();
        this.out += block.value;
        this.cr();
        break;
      case 'blockquote':
        this.cr();
        this.out += '<blockquote>';
        this.cr();
        this.blocks(block.children);
        this.cr();
        this.out += '</blockquote>';
        this.cr();
        break;
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul';
        const start =
          block.ordered && block.start !== 1 ? ` start="${block.start}"` : '';
        this.cr();
        this.out += `<${tag}${start}>`;
        this.cr();
        for (const item of block.children) {
          this.out += '<li>';
          if (item.checked !== null) {
            this.out += `<input type="checkbox" disabled=""${item.checked ? ' checked=""' : ''} /> `;
          }
          this.blocks(item.children, block.tight);
          this.out += '</li>';
          this.cr();
        }
        this.out += `</${tag}>`;
        this.cr();
        break;
      }
      case 'table': {
        this.cr();
        this.out += '<table>\n<thead>\n<tr>\n';
        const align = (index: number) => {
          const value = block.align[index];
          return value ? ` align="${value}"` : '';
        };
        block.head.forEach((cell, index) => {
          this.out += `<th${align(index)}>${inline(cell)}</th>\n`;
        });
        this.out += '</tr>\n</thead>\n';
        if (block.rows.length > 0) {
          this.out += '<tbody>\n';
          for (const row of block.rows) {
            this.out += '<tr>\n';
            row.cells.forEach((cell, index) => {
              this.out += `<td${align(index)}>${inline(cell)}</td>\n`;
            });
            this.out += '</tr>\n';
          }
          this.out += '</tbody>\n';
        }
        this.out += '</table>';
        this.cr();
        break;
      }
    }
  }
}

/** The blocks as HTML in the reference shape. */
export function toHtml(blocks: MdBlock[]): string {
  const writer = new Writer();
  writer.blocks(blocks);
  writer.cr();
  return writer.out;
}
