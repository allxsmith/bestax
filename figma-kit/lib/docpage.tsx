// The documentation frame on every component page. Rendered like any component and
// converted by the same walker, so its tags, tables and examples are kit instances.
import React from 'react';
import type { KitSpec } from './kit';
const C = {
  page: {
    width: 1200,
    padding: 64,
    display: 'flex',
    flexDirection: 'column',
    gap: 48,
    background: 'var(--bulma-scheme-main)',
    color: 'var(--bulma-text)',
  } as React.CSSProperties,
  col: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  } as React.CSSProperties,
};
const H = ({ children }: { children: React.ReactNode }) => (
  <p
    data-kit-name="heading"
    style={{
      fontSize: 24,
      fontWeight: 600,
      lineHeight: 1.125,
      color: 'var(--bulma-text-strong)',
    }}
  >
    {children}
  </p>
);
const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section data-kit-name={title} style={C.col}>
    <H>{title}</H>
    {children}
  </section>
);
const strip = (s: string) =>
  s
    .replace(/`/g, '')
    .replace(/\*\*/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
/** Prop names and values stand in code type: what the spec puts in backticks, names in camel case and prop=value, and the names that open a sentence. */
function say(s: string, names: Set<string>): React.ReactNode {
  const t = s.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  const out: React.ReactNode[] = [];
  const code = (c: string) => (
    <span
      key={out.length}
      style={{
        fontFamily: 'var(--bulma-family-code)',
        lineHeight: 1,
        color: 'var(--bulma-text-strong)',
      }}
    >
      {c}
    </span>
  );
  let at = 0;
  for (const m of t.matchAll(
    /`([^`]+)`|(?<![\w./-])([a-z]+[A-Z]\w*|[a-z][\w-]*=(?:"[^"]*"|\{[^}]*\}|[\w-]+))(?![\w/-])|(?<=^|\. )([a-z][\w-]*(?:, [a-z][\w-]*)* (?:and|or) [a-z][\w-]*)(?= )|(?<=^|\. )([a-z][\w-]*)(?= (?!and\b|or\b)|:)/g
  )) {
    const list = m[3]?.split(/(, | and | or )/);
    if (list) {
      if (list.every((w, i) => i % 2 || names.has(w))) {
        if (m.index! > at) out.push(t.slice(at, m.index));
        list.forEach((w, i) => out.push(i % 2 ? w : code(w)));
        at = m.index! + m[0].length;
      }
      continue;
    }
    const c = m[1] ?? m[2] ?? (names.has(m[4]) ? m[4] : null);
    if (!c) continue;
    if (m.index! > at) out.push(t.slice(at, m.index));
    out.push(code(c));
    at = m.index! + m[0].length;
  }
  if (at < t.length) out.push(t.slice(at));
  return out.length > 1 || at ? out : t;
}
/** Cut at a boundary, never inside a word. */
const short = (s: string, n: number, at: string) =>
  s.length <= n
    ? s
    : s.slice(0, s.lastIndexOf(at, n)) + (at === ', ' ? '.' : at + '…');
const List = ({
  items,
  mark,
  names,
}: {
  items: string[];
  mark?: string;
  names: Set<string>;
}) => (
  <div
    data-kit-name="list"
    style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
  >
    {items.map((t, i) => (
      <div key={i} data-kit-name="item" style={{ display: 'flex', gap: 12 }}>
        <span
          data-kit-name="mark"
          style={{
            width: 16,
            flexShrink: 0,
            fontWeight: 600,
            ...(mark
              ? {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 24,
                }
              : {}),
            color:
              mark === 'check'
                ? 'var(--bulma-success-on-scheme)'
                : mark
                  ? 'var(--bulma-danger-on-scheme)'
                  : 'var(--bulma-text-weak)',
          }}
        >
          {mark ? (
            <i className={`fas fa-${mark}`} style={{ fontSize: 16 }} />
          ) : (
            '•'
          )}
        </span>
        <p style={{ flex: 1 }}>{say(t, names)}</p>
      </div>
    ))}
  </div>
);
const Row = ({ cells, head }: { cells: string[]; head?: boolean }) => (
  <div
    data-kit-name="row"
    style={{
      display: 'flex',
      gap: 24,
      padding: '8px 0',
      borderBottom: '1px solid var(--bulma-border-weak)',
    }}
  >
    {cells.map((c, i) => (
      <p
        key={i}
        data-kit-name="cell"
        style={{
          width: i === 0 ? 190 : i === 1 ? 300 : undefined,
          flex: i === 2 ? 1 : undefined,
          flexShrink: 0,
          minWidth: 0,
          fontSize: i === 1 && !head ? 14 : 16,
          fontWeight: head || i === 0 ? 600 : 400,
          fontFamily: i === 1 && !head ? 'var(--bulma-family-code)' : undefined,
          color: head || i === 0 ? 'var(--bulma-text-strong)' : undefined,
          lineHeight: i === 1 && !head ? '24px' : undefined,
          overflowWrap: 'anywhere',
          whiteSpace: i === 0 ? 'pre-line' : undefined,
        }}
      >
        {c || ' '}
      </p>
    ))}
  </div>
);
const Panel = ({
  dark,
  i,
  ex,
  beside,
}: {
  dark?: boolean;
  beside?: boolean;
  i: number;
  ex: NonNullable<KitSpec['examples']>[number];
}) => (
  <div
    data-kit-mode={dark ? 'Dark' : 'Light'}
    data-kit-name={dark ? 'Dark' : 'Light'}
    data-example={i}
    style={{
      flex: beside ? '1 0 calc(50% - 12px)' : 1,
      minWidth: 0,
      padding: 32,
      borderRadius: 12,
      border: '1px solid var(--bulma-border)',
      background: 'var(--bulma-scheme-main)',
    }}
  >
    {ex.render()}
  </div>
);
export function DocPage({ spec, record }: { spec: KitSpec; record: any }) {
  const d = spec.docs ?? {};
  const part = record?.parts?.[0];
  const shown = new Set(d.props ?? []);
  const props = (record?.parts ?? [])
    .flatMap((p: any, pi: number) =>
      (p.props ?? [])
        .filter(
          (x: any) =>
            !x.deprecated &&
            (!x.inherited || shown.has(pi ? `${p.path}.${x.name}` : x.name)) &&
            (shown.has(x.name) ||
              !/^(className|style|ref|key|as|textColor|bgColor)$/.test(
                x.name
              )) &&
            !/=>|EventHandler/.test(x.type) &&
            (!/^Partial<|FieldBinding|PickerPreset|CodeBlockProps|ExtraProps|\bRef\b|HTMLAttributes|Aria(Attributes|Role)/.test(
              x.type
            ) ||
              shown.has(x.name))
        )
        .filter((x: any) =>
          pi === 0
            ? !shown.size || shown.has(x.name)
            : shown.has(`${p.path}.${x.name}`)
        )
        .map((x: any) => ({
          ...x,
          name:
            pi && !/Base$/.test(p.path)
              ? `${p.path.split('.').pop()}.${x.name}`
              : x.name,
        }))
    )
    .slice(0, 24);
  const names = new Set<string>([
    ...(record?.parts ?? []).flatMap((p: any) =>
      (p.props ?? []).map((x: any) => x.name)
    ),
    ...spec.sets.flatMap(x => [
      ...Object.entries(x.axes ?? {}).flatMap(([k, v]) => [
        k,
        ...v.map(String),
      ]),
      ...[x.text, x.show, x.swap, x.slots].flatMap(o => Object.keys(o ?? {})),
    ]),
  ]);
  return (
    <div data-kit-name="Docs" style={C.page}>
      <header data-kit-name="Header" style={C.col}>
        <p
          data-kit-name="group"
          style={{ fontWeight: 600, color: 'var(--bulma-primary-on-scheme)' }}
        >
          {spec.group}
        </p>
        <p
          data-kit-name="title"
          style={{
            fontSize: 48,
            fontWeight: 600,
            lineHeight: 1.125,
            color: 'var(--bulma-text-strong)',
          }}
        >
          {spec.name}
        </p>
        <p data-kit-name="summary" style={{ fontSize: 20, lineHeight: 1.5 }}>
          {strip(d.summary ?? part?.summary ?? record?.purpose ?? '')}
        </p>
        {record?.import && (
          <div
            data-kit-name="import"
            style={{
              padding: '12px 16px',
              borderRadius: 6,
              background: 'var(--bulma-background)',
            }}
          >
            <p
              data-kit-name="code"
              style={{ fontFamily: 'var(--bulma-family-code)', fontSize: 16 }}
            >
              {record.import}
            </p>
          </div>
        )}
        {record?.docsUrl && (
          <p
            data-kit-name={'link ' + record.docsUrl}
            style={{ color: 'var(--bulma-link-text)' }}
          >
            Documentation on bestax.io
          </p>
        )}
      </header>
      {spec.examples?.length ? (
        <Section title="Examples">
          <div data-kit-name="examples" style={{ ...C.col, gap: 40 }}>
            {spec.examples.map((e, i) => {
              const beside = (e.width ?? 0) <= 480;
              return (
                <div key={i} data-kit-name={e.title} style={C.col}>
                  <div data-kit-name="about" style={{ ...C.col, gap: 4 }}>
                    <p
                      data-kit-name="example-title"
                      style={{
                        fontWeight: 600,
                        color: 'var(--bulma-text-strong)',
                      }}
                    >
                      {e.title}
                    </p>
                    {e.note && <p>{say(e.note, names)}</p>}
                  </div>
                  <div
                    data-kit-name="modes"
                    style={{
                      display: 'flex',
                      flexDirection: beside ? 'row' : 'column',
                      gap: 24,
                    }}
                  >
                    <Panel i={i} ex={e} beside={beside} />
                    <Panel dark i={i} ex={e} beside={beside} />
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      ) : null}
      {d.anatomy?.length ? (
        <Section title="Anatomy">
          <div
            data-kit-name="list"
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            {d.anatomy.map(([a, b], i) => (
              <div
                key={i}
                data-kit-name="part"
                style={{
                  display: 'flex',
                  gap: 24,
                  padding: '8px 0',
                  borderBottom: '1px solid var(--bulma-border-weak)',
                }}
              >
                <p
                  data-kit-name="name"
                  style={{
                    width: 240,
                    flexShrink: 0,
                    fontWeight: 600,
                    color: 'var(--bulma-text-strong)',
                  }}
                >{`${i + 1}. ${a}`}</p>
                <p style={{ flex: 1 }}>{say(b, names)}</p>
              </div>
            ))}
          </div>
        </Section>
      ) : null}
      {d.usage?.length ? (
        <Section title="Usage">
          <List items={d.usage} names={names} />
        </Section>
      ) : null}
      {d.dos?.length || d.donts?.length ? (
        <section
          data-kit-name="Do and don't"
          style={{ display: 'flex', gap: 24 }}
        >
          {(
            [
              ['Do', d.dos, 'check', 'success'],
              ["Don't", d.donts, 'xmark', 'danger'],
            ] as const
          ).map(([t, l, m, h]) =>
            l?.length ? (
              <div
                key={t}
                data-kit-name={t}
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  padding: 24,
                  borderRadius: 12,
                  borderTop: `4px solid var(--bulma-${h})`,
                  background: 'var(--bulma-background)',
                }}
              >
                <H>{t}</H>
                <List items={[...l]} mark={m} names={names} />
              </div>
            ) : null
          )}
        </section>
      ) : null}
      {d.states?.length ? (
        <Section title="States">
          <List items={d.states} names={names} />
        </Section>
      ) : null}
      {props.length ? (
        <Section title="Props">
          <div
            data-kit-name="table"
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            <Row head cells={['Prop', 'Values', 'What it does']} />
            {props.map((p: any) => (
              <Row
                key={p.name}
                cells={[
                  p.name.length > 20 ? p.name.replace('.', '.\n') : p.name,
                  short(p.values ?? p.type, 220, ' | '),
                  short(
                    strip(p.description ?? '').split(/(?<=\.)\s/)[0],
                    420,
                    ', '
                  ),
                ]}
              />
            ))}
          </div>
        </Section>
      ) : null}
      {d.a11y?.length ? (
        <Section title="Accessibility">
          <List items={d.a11y} names={names} />
        </Section>
      ) : null}
    </div>
  );
}
