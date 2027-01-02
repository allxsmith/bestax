import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  CopyButton,
  DataTable,
  Icon,
  Link,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { useNow } from '../clock.ts';
import type { Claim } from '../fittings/types.ts';
import {
  ago,
  clock,
  daysBetween,
  isMoving,
  secondsTaken,
  short,
} from '../format.ts';
import { COIN } from '../site.ts';
import { DESKTOP, TABLET, useIsUnder } from './useIsUnder.ts';

const STATES = {
  sending: { color: 'warning', icon: 'clock', words: 'On its way' },
  'in-a-block': { color: 'warning', icon: 'clock', words: 'On its way' },
  settled: { color: 'success', icon: 'check', words: 'Arrived' },
  failed: { color: 'danger', icon: 'xmark', words: 'Failed' },
} as const;

export const ClaimState = ({ claim }: { claim: Claim }) => {
  const { color, icon, words } = STATES[claim.state];
  return (
    <PaleTag color={color} isRounded>
      <Icon name={icon} size="small" />
      <span>{words}</span>
    </PaleTag>
  );
};

/** Claims, newest first. A phone has each one's number and time under its address. */
export function ClaimTable({
  claims,
  caption,
  empty,
}: {
  claims: Claim[];
  caption: string;
  empty?: ReactNode;
}) {
  const isPhone = useIsUnder(TABLET);
  const isNarrow = useIsUnder(DESKTOP);
  const now = useNow();
  const link = (claim: Claim) => (
    <Link as={RouterLink} to={`/claims/${claim.id}`}>
      {claim.id}
    </Link>
  );
  const took = (claim: Claim) => {
    const seconds = secondsTaken(claim);
    if (seconds !== null) return `${seconds} s`;
    return isMoving(claim) ? 'Not yet' : '–';
  };
  const columns: DataTableColumn<Claim>[] = isPhone
    ? [
        {
          id: 'to',
          header: 'Claim',
          isRowHeader: true,
          cell: claim => (
            <>
              <span className="is-mono">{short(claim.to)}</span>
              <span className="under">
                {link(claim)}, {ago(claim.askedAt, now)}
              </span>
            </>
          ),
        },
        {
          id: 'state',
          header: 'Now',
          align: 'right',
          cell: claim => (
            <>
              <ClaimState claim={claim} />
              <span className="under">{took(claim)}</span>
            </>
          ),
        },
      ]
    : [
        { id: 'id', header: 'Claim', isRowHeader: true, cell: link },
        {
          id: 'to',
          header: 'To',
          cell: claim => (
            <span className="address">
              <span className="is-mono">{short(claim.to)}</span>
              <CopyButton
                value={claim.to}
                showLabel={false}
                size="small"
                color="ghost"
                labels={{ copy: `Copy the address of ${claim.id}` }}
              />
            </span>
          ),
        },
        {
          id: 'amount',
          header: 'Amount',
          format: (_, claim) => `${claim.amount} ${COIN}`,
        },
        {
          id: 'askedAt',
          header: 'Asked for',
          cell: claim => (
            <>
              {clock(claim.askedAt)}{' '}
              <span className="is-quiet">
                {daysBetween(claim.askedAt, now) > 0 && 'on '}
                {ago(claim.askedAt, now)}
              </span>
            </>
          ),
        },
        { id: 'took', header: 'Took', format: (_, claim) => took(claim) },
        {
          id: 'state',
          header: 'Now',
          cell: claim => <ClaimState claim={claim} />,
        },
      ];
  return (
    <DataTable
      className="claims"
      caption={<span className="is-sr-only">{caption}</span>}
      // Every claim is for the same amount, so a narrow table leaves it out.
      columns={columns.filter(({ id }) => !isNarrow || id !== 'amount')}
      data={claims}
      getRowId={claim => claim.id}
      isFullwidth
      empty={empty}
    />
  );
}
