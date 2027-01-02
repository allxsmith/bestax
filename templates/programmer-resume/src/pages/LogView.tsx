import { Hit } from '../composites/Hit';
import { LogLines } from '../composites/LogLines';
import { useDesk, useIsNarrow, useTitle } from '../composites/hooks';
import { historyFor } from '../data/history';

/** The same resume as a log of everything so far. */
export function LogView() {
  const { pick } = useDesk();
  const isNarrow = useIsNarrow();
  useTitle('the log');
  const commits = historyFor(pick);
  return (
    <div className="log">
      <h1>A history, newest first</h1>
      <p className="is-quiet">Side projects branch off. School merges in.</p>
      <div className="log-graph">
        <LogLines
          commits={commits}
          row={isNarrow ? 104 : 78}
          lane={isNarrow ? 26 : 40}
        />
        <ol>
          {commits.map(commit => (
            <li
              key={commit.id}
              id={commit.id}
              data-entry={commit.text.split(/[:.]/)[0]}
              tabIndex={-1}
            >
              <p className="log-text">
                <Hit>{commit.text}</Hit>
                {commit.isNow && <b className="sticker">now</b>}
              </p>
              <p className="log-when">
                <span>{commit.hash}</span>
                <Hit>{commit.when}</Hit>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
