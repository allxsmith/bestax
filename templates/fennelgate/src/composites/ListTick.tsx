import type { MouseEvent } from 'react';
import { useHref, useNavigate } from 'react-router';

/** What Recharts hands a tick it draws: where it goes, and its category. */
interface TickProps {
  x?: number | string;
  y?: number | string;
  textAnchor?: 'start' | 'middle' | 'end' | 'inherit';
  payload?: { value: string };
}

/**
 * A category's name on a chart's axis, as a link to its rows: the way in for
 * a keyboard and a screen reader, where a bar only takes a press.
 */
export function ListTick({
  x,
  y,
  textAnchor,
  payload,
  to,
  label,
}: TickProps & {
  /** Where its rows are, or nothing when it has none. */
  to: (category: string) => string | null;
  label: (category: string) => string;
}) {
  const category = payload?.value ?? '';
  const path = to(category);
  const href = useHref(path ?? '');
  const navigate = useNavigate();
  const follow = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    if (path !== null) void navigate(path);
  };
  const isBelow = textAnchor === 'middle';
  const name = (
    <text
      className={path === null ? 'chart-tick' : 'list-tick'}
      x={x}
      y={y}
      dy={isBelow ? '0.9em' : '0.35em'}
      textAnchor={textAnchor}
    >
      {category}
    </text>
  );
  return path === null ? (
    name
  ) : (
    <a href={href} onClick={follow} aria-label={label(category)}>
      {name}
    </a>
  );
}
