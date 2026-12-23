import type { ReactNode } from 'react';
import { DescriptionList, IconText } from '@allxsmith/bestax-bulma';

/** Terms beside their values, each term with its icon, in divided rows. */
export function Facts({
  items,
}: {
  items: [term: string, value: ReactNode, icon: string][];
}) {
  return (
    <DescriptionList orientation="horizontal" hasDividers>
      {items.map(([term, value, icon]) => (
        <DescriptionList.Item
          key={term}
          label={
            <IconText
              iconProps={{ name: icon }}
              display="flex"
              flexWrap="nowrap"
            >
              {term}
            </IconText>
          }
          value={value}
        />
      ))}
    </DescriptionList>
  );
}
