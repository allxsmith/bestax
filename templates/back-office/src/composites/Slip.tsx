import type { Receipt } from '../office';
import { sum } from '../reading';
import { Facts } from './Page';

/** A till receipt, drawn from what was read off it. */
export const Slip = ({ receipt }: { receipt: Receipt }) => (
  <figure className="slip" aria-label={`Receipt from ${receipt.from}`}>
    <p className="slip-name">{receipt.from}</p>
    {receipt.place ? <p>{receipt.place}</p> : null}
    <Facts
      facts={[
        ...receipt.lines.map(
          ({ what, amount }) => [what, amount.toFixed(2)] as [string, string]
        ),
        ['Paid', sum(receipt.lines.map(({ amount }) => amount)).toFixed(2)],
      ]}
    />
    <p>Thank you, come again</p>
  </figure>
);
