import { Icon } from '@allxsmith/bestax-bulma';

/** An arrow up and away for what leaves, and down and in for what arrives. */
export const Arrow = ({ way }: { way: 'in' | 'out' }) => (
  <Icon name={way === 'in' ? 'arrow-down' : 'arrow-up'} className="arrow" />
);
