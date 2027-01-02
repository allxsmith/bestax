import { Icon } from '@allxsmith/bestax-bulma';

/** From one version to another. */
export const Move = ({ from, to }: { from: string; to: string }) => (
  <span className="move">
    {from}
    <Icon name="arrow-right" size="small" />
    <span className="is-sr-only">to </span>
    <strong>{to}</strong>
  </span>
);
