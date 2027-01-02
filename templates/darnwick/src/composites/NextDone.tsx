import { Link } from 'react-router';
import { Paragraph } from '@allxsmith/bestax-bulma';
import { md, team } from '../blocks/skelderby-world';
import { Panel } from './Panel';
import { useDesk } from './desk';

/** The next four fixes to be finished. */
export function NextDone() {
  const { jobs } = useDesk();
  const next = [...jobs].sort((a, b) => a.end - b.end).slice(0, 4);
  return (
    <Panel title="Next to be done" lead="If the week goes as planned.">
      {next.length === 0 && <Paragraph>Every finding is fixed.</Paragraph>}
      <ul className="lines">
        {next.map(({ fix, team: id, doneOn }) => (
          <li key={fix.id} className="next-line">
            <span className="is-quiet">{md(doneOn)}</span>
            <div>
              <Link to={`/findings/${fix.id}`}>{fix.title}</Link>
              <span className="is-quiet">
                {team(id).name}, {fix.id}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
