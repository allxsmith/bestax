import { Paragraph } from '@allxsmith/bestax-bulma';
import { dollars } from '../format.ts';
import type { Length } from '../prices.ts';
import { Lines } from './Lines.tsx';

/** The price, line by line, and what it comes to. */
export const Bill = ({
  lengths,
  total,
}: {
  lengths: Length[];
  total: number;
}) => (
  <>
    <Lines
      className="is-figures is-bill"
      rows={lengths.map(({ id, name, about, price }, index) => ({
        id,
        label: (
          <>
            {name}
            {index > 0 && <small>{about}</small>}
          </>
        ),
        value: dollars(price),
      }))}
    />
    <Paragraph className="in-all">
      <span>About</span> <span>{dollars(total)}</span>
    </Paragraph>
  </>
);
