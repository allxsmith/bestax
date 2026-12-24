import { Table } from '@allxsmith/bestax-bulma';
import { inWords, latitude, sideOf, type Noon } from '../sun';

/** A noon sight's arithmetic, a line at a time, as it's written on paper. */
export function Worked({ noon, title }: { noon: Noon; title: string }) {
  const lines: [string, string, string][] = [
    ['Overhead', '', '90° 00.0′'],
    ['Take away the sun’s height', '−', inWords(noon.height)],
    ['The sun’s distance from overhead', '=', inWords(noon.fromOverhead)],
    [
      `${noon.sameSide ? 'Add' : 'Take away'} the sun’s distance ${sideOf(noon.sun) === 'S' ? 'south' : 'north'}`,
      noon.sameSide ? '+' : '−',
      inWords(noon.sun),
    ],
    ['Your latitude', '=', latitude(noon.place)],
  ];
  return (
    <Table isFullwidth className="noon-lined">
      <caption>{title}</caption>
      <tbody>
        {lines.map(([label, sign, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>
              {sign} {value}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
