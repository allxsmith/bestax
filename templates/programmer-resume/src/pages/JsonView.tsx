import { useState, type CSSProperties, type ReactNode } from 'react';
import { Button, Buttons, Icon, useClipboard } from '@allxsmith/bestax-bulma';
import { saveFile } from '../blocks/file-save';
import { Hit } from '../composites/Hit';
import { useDesk, useFind, useTitle } from '../composites/hooks';
import { printsAs, rowsOf } from '../data/json';
import { RESUME } from '../data/resume';

const FILE = JSON.stringify(RESUME, null, 2);

/** Keys, words and numbers, each in their own color. */
function colored(text: string): ReactNode[] {
  return text
    .split(/("(?:[^"\\]|\\.)*"(?:\s*:)?|\b\d+\b|\btrue\b|\bfalse\b)/)
    .map((part, index) => {
      if (index % 2 === 0) return part;
      const kind = part.endsWith(':')
        ? 'is-key'
        : part.startsWith('"')
          ? 'is-word'
          : 'is-number';
      return (
        <span key={index} className={kind}>
          <Hit>{part}</Hit>
        </span>
      );
    });
}

/** The file the page is made from, and what each part of it prints as. */
export function JsonView() {
  const { pick, say } = useDesk();
  const word = useFind();
  useTitle('the data');
  const [open, setOpen] = useState(new Set(['work', 'work.1']));
  const [picked, setPicked] = useState('work.1');
  const { copy, copied } = useClipboard();
  // Looking for a word opens all of it, so no match is out of sight.
  const rows = rowsOf(part => Boolean(word) || open.has(part));
  const [name, rest] = printsAs(picked, pick);
  const toggle = (part: string) => {
    const next = new Set(open);
    if (!next.delete(part)) next.add(part);
    setOpen(next);
    setPicked(part);
  };
  return (
    <div className="json">
      <div className="json-head">
        <h1>resume.json</h1>
        <Buttons mb="0">
          <Button
            onClick={() =>
              void copy(FILE).then(isCopied =>
                say(isCopied ? 'Copied resume.json' : 'Can’t copy here')
              )
            }
          >
            <Icon
              name={copied ? 'check' : 'copy'}
              variant={copied ? 'solid' : 'regular'}
            />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </Button>
          <Button
            onClick={() => {
              saveFile('resume.json', FILE, 'application/json');
              say('Downloaded resume.json');
            }}
          >
            <Icon name="download" />
            <span>Download</span>
          </Button>
        </Buttons>
      </div>
      <ol className="json-rows">
        {rows.map(({ id, depth, text, fold, inside }) => {
          const line = (
            <span
              className="json-text"
              style={{ '--depth': depth } as CSSProperties}
            >
              {colored(text)}
            </span>
          );
          return (
            <li
              key={id}
              className={inside.includes(picked) ? 'is-picked' : undefined}
            >
              {fold && !word ? (
                <button
                  type="button"
                  aria-expanded={fold.isOpen}
                  data-entry={fold.name}
                  onClick={() => toggle(fold.part)}
                >
                  <Icon name={fold.isOpen ? 'chevron-down' : 'chevron-right'} />
                  {line}
                </button>
              ) : (
                line
              )}
            </li>
          );
        })}
      </ol>
      <div className="json-prints" aria-live="polite">
        <p className="is-quiet">The marked part prints as</p>
        <p>
          {name && <b>{name}</b>}
          {rest}
        </p>
      </div>
    </div>
  );
}
