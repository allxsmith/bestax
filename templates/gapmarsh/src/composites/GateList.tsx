import { Button } from '@allxsmith/bestax-bulma';
import { s } from '../blocks/skelderby-world';
import { Gate } from '../fen/shapes.tsx';
import { useGapmarsh } from '../gapmarsh.tsx';
import { cutBy } from '../walk.ts';

/** The map's gates again, as a list: what each would cut, the most first. */
export function GateList() {
  const { places, ways, points, closed, setIsClosed } = useGapmarsh();
  const drawn = { places, ways };
  const byCut = points
    .map(point => ({ point, cut: cutBy(drawn, point) }))
    .sort((one, two) => two.cut - one.cut);
  return (
    <ul className="gates">
      {byCut.map(({ point }) => {
        const isClosed = closed.includes(point);
        const cut = cutBy(drawn, point, closed);
        return (
          <li key={point.id}>
            <Button
              className="gate-row"
              aria-pressed={isClosed}
              onClick={() => setIsClosed(point.id, !isClosed)}
            >
              <Gate isClosed={isClosed} />
              <span>
                <strong>{point.name}</strong>
                <span className="under is-quiet">
                  {point.finding && `${point.finding.id}, `}
                  {point.team}, about {point.hours} hours
                </span>
              </span>
              <span className="gate-cut">
                <strong>{cut}</strong>
                <span className="under is-quiet">
                  {isClosed ? 'cut' : s(cut, 'way')}
                </span>
              </span>
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
