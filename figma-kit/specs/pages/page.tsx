// Shared parts of the pages around the components: Cover, Start here, Colors and the rest.
// A layer named like a variable ('spacing/4', 'weight/bold') is bound to that variable by
// runtime/pages/finish.js, and one named 'link https://…' becomes a link there.
import type { CSSProperties, ReactNode } from 'react';
const c = (n: string) => `var(--bulma-${n})`;
export const col = (gap: number, more: CSSProperties = {}): CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  gap,
  ...more,
});
export const row = (gap: number, more: CSSProperties = {}): CSSProperties => ({
  display: 'flex',
  gap,
  ...more,
});
export const Box = ({
  name,
  style,
  children,
}: {
  name: string;
  style?: CSSProperties;
  children?: ReactNode;
}) => (
  <div data-kit-name={name} style={style}>
    {children}
  </div>
);
export const P = ({
  children,
  name = 'text',
  style,
}: {
  children: ReactNode;
  name?: string;
  style?: CSSProperties;
}) => (
  <p data-kit-name={name} style={style}>
    {children}
  </p>
);
export const Strong = ({
  children,
  name = 'name',
  style,
}: {
  children: ReactNode;
  name?: string;
  style?: CSSProperties;
}) => (
  <P name={name} style={{ fontWeight: 600, color: c('text-strong'), ...style }}>
    {children}
  </P>
);
export const Code = ({
  children,
  name = 'code',
  style,
}: {
  children: ReactNode;
  name?: string;
  style?: CSSProperties;
}) => (
  <P
    name={name}
    style={{ fontFamily: c('family-code'), fontSize: 16, ...style }}
  >
    {children}
  </P>
);
export const Link = ({
  to,
  children,
  style,
}: {
  to: string;
  children?: ReactNode;
  style?: CSSProperties;
}) => (
  <P name={'link ' + to} style={{ color: c('link-text'), ...style }}>
    {children ?? to.replace('https://', '')}
  </P>
);
export const H = ({ children }: { children: ReactNode }) => (
  <P
    name="heading"
    style={{
      fontSize: 24,
      fontWeight: 600,
      lineHeight: 1.125,
      color: c('text-strong'),
    }}
  >
    {children}
  </P>
);
export const Page = ({
  title,
  group,
  summary,
  children,
  pad = 64,
}: {
  title: string;
  group: string;
  summary: string;
  children?: ReactNode;
  pad?: number;
}) => (
  <div
    data-kit-name="page"
    style={col(64, {
      padding: pad,
      background: c('scheme-main'),
      color: c('text'),
    })}
  >
    <header data-kit-name="Header" style={col(16)}>
      <P
        name="group"
        style={{ fontWeight: 600, color: c('primary-on-scheme') }}
      >
        {group}
      </P>
      <P
        name="title"
        style={{
          fontSize: 48,
          fontWeight: 600,
          lineHeight: 1.125,
          color: c('text-strong'),
        }}
      >
        {title}
      </P>
      <Box name="summary" style={{ width: 880 }}>
        <P name="text" style={{ fontSize: 20, lineHeight: 1.5 }}>
          {summary}
        </P>
      </Box>
    </header>
    {children}
  </div>
);
export const Section = ({
  title,
  note,
  children,
  gap = 16,
}: {
  title: string;
  note?: string;
  children?: ReactNode;
  gap?: number;
}) => (
  <section data-kit-name={title} style={col(gap)}>
    <H>{title}</H>
    {note ? (
      <Box name="note" style={{ width: 880 }}>
        <P>{note}</P>
      </Box>
    ) : null}
    {children}
  </section>
);
export const line: CSSProperties = {
  borderBottom: `1px solid ${c('border-weak')}`,
};
export const panel: CSSProperties = {
  padding: 32,
  borderRadius: 12,
  border: `1px solid ${c('border')}`,
  background: c('scheme-main'),
};
export const List = ({ items }: { items: string[] }) => (
  <div data-kit-name="list" style={col(8)}>
    {items.map(t => (
      <div key={t} data-kit-name="item" style={row(12)}>
        <span
          data-kit-name="mark"
          style={{
            width: 16,
            flexShrink: 0,
            fontWeight: 600,
            color: c('text-weak'),
          }}
        >
          •
        </span>
        <p style={{ flex: 1 }}>{t}</p>
      </div>
    ))}
  </div>
);
/** An SVG as a background, so its own colors stay in the drawing. finish.js binds the brand blues to the Brand variables. */
export const svg = (s: string, w: number, h: number): CSSProperties => ({
  width: w,
  height: h,
  flexShrink: 0,
  background: `url("data:image/svg+xml,${encodeURIComponent(s)}") 0 0 / ${w}px ${h}px no-repeat`,
});
/** The text of an SVG file imported as a data address. */
export const source = (u: string) => {
  const d = u.slice(u.indexOf(',') + 1);
  return /;base64,/.test(u) ? atob(d) : decodeURIComponent(d);
};
export { c };
