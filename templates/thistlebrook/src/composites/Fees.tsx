import { DescriptionList } from '@allxsmith/bestax-bulma';

/** Fees, each beside what it's for, on a phone too. */
export function Fees({ fees }: { fees: readonly [string, string][] }) {
  return (
    <DescriptionList hasDividers orientation="horizontal">
      {fees.map(([what, fee]) => (
        <DescriptionList.Item key={what} label={what} value={fee} />
      ))}
    </DescriptionList>
  );
}
