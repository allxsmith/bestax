import type { ReactNode } from 'react';
import type { Entry } from '../bakehouse';

/** What has happened, the newest first. */
export function History({
  entries,
  dayText,
}: {
  entries: readonly Entry[];
  dayText: (day: string) => ReactNode;
}) {
  return (
    <ol className="history">
      {entries.map(({ on, what }, at) => (
        <li key={`${on} ${at}`}>
          <span className="is-quiet">{dayText(on)}</span>
          <span>{what}</span>
        </li>
      ))}
    </ol>
  );
}
