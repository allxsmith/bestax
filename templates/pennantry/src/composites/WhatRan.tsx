import { Span, Table } from '@allxsmith/bestax-bulma';
import type { Total } from '../data/figures';
import { WEEKS, dateOf, type Piece } from '../data/season';
import { count, money } from '../data/write';
import { Net } from './money';

export interface Ran {
  piece: Piece;
  total: Total;
}

export const isStillOn = (piece: Piece) => piece.to === WEEKS - 1;

/** What a campaign ran, with what each piece cost and brought in. */
export function WhatRan({ rows, when }: { rows: Ran[]; when: string }) {
  return (
    <Table
      isFullwidth
      className="figures"
      aria-label={`What ran, ${when}`}
      mb="0"
    >
      <Table.Thead>
        <Table.Tr>
          <Table.Th scope="col">What ran</Table.Th>
          <Table.Th scope="col" className="is-figure is-wide-only">
            Visits
          </Table.Th>
          <Table.Th scope="col" className="is-figure">
            Booked
          </Table.Th>
          <Table.Th scope="col" className="is-figure is-wide-only">
            Spent
          </Table.Th>
          <Table.Th scope="col" className="is-figure">
            Made or lost
          </Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {rows.map(({ piece, total }) => (
          <Table.Tr key={piece.name}>
            <Table.Th scope="row">
              {piece.name}
              <Span className="is-quiet ran-dates" textSize="7">
                {isStillOn(piece)
                  ? `Since ${dateOf(piece.from * 7)}`
                  : `Stopped ${dateOf(piece.to * 7 + 6)}`}
              </Span>
            </Table.Th>
            <Table.Td className="is-figure is-wide-only">
              {count(total.visits)}
            </Table.Td>
            <Table.Td className="is-figure">{count(total.booked)}</Table.Td>
            <Table.Td className="is-figure is-wide-only">
              {money(total.spend)}
            </Table.Td>
            <Table.Td className="is-figure">
              <Span textWeight="semibold">
                <Net value={total.net} />
              </Span>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
