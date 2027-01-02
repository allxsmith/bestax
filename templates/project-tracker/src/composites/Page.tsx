import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Box, Icon, Title } from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import { needsFirst } from '../reading';
import { useWork } from '../work';
import { useBookColors } from './Book';

/** The pink wall at the top of every page, with its heading. */
export const Wall = ({
  over,
  title,
  lead,
  actions,
  children,
}: {
  over?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) => (
  <div className="wall">
    <div className="wall-head">
      <div className="wall-words">
        {over ? <p className="wall-over">{over}</p> : null}
        <Title as="h1" className={children ? 'head-1' : 'head-2'}>
          {title}
        </Title>
        {lead ? <p className="wall-lead">{lead}</p> : null}
      </div>
      {actions ? <div className="wall-actions">{actions}</div> : null}
    </div>
    {children}
  </div>
);

export const VIEWS = [
  ['/', 'Shelf', 'book'],
  ['/piles', 'Piles', 'layer-group'],
  ['/list', 'List', 'list-ul'],
  ['/timeline', 'Timeline', 'chart-gantt'],
  ['/calendar', 'Calendar', 'calendar-days'],
] as const;

/** The five ways to see the same work. */
export const Views = ({ at }: { at: (typeof VIEWS)[number][0] }) => (
  <nav className="views" aria-label="Ways to see the work">
    {VIEWS.map(([to, name, icon]) => (
      <Link key={to} to={to} aria-current={to === at ? 'page' : undefined}>
        <Icon name={icon} size="small" />
        <span>{name}</span>
      </Link>
    ))}
  </nav>
);

/** A white card with a heading. */
export const Card = ({
  title,
  note,
  className = '',
  children,
}: {
  title?: ReactNode;
  note?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <Box className={`slab ${className}`}>
    {title ? (
      <Title as="h2" className="head-3">
        {title}
      </Title>
    ) : null}
    {note ? <p className="slab-note is-quiet">{note}</p> : null}
    {children}
  </Box>
);

/** A strip of a book's color, standing for it in a list. */
export const Strip = ({ thing }: { thing: Thing }) => {
  const colors = useBookColors();
  return <span className="strip" style={colors(thing)} aria-hidden="true" />;
};

/** What something waits for, in a line. Nothing when it waits for nothing. */
export const Needs = ({ thing }: { thing: Thing }) => {
  const { board } = useWork();
  const first = needsFirst(board, thing);
  return first.length ? (
    <span className="needs">
      <Icon name="link" size="small" />
      <span>Needs first: {first.map(({ title }) => title).join(', ')}</span>
    </span>
  ) : null;
};
