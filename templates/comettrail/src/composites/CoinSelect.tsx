// A select of the coins, for the pages that move one.
import { useId } from 'react';
import { Field, Select } from '@allxsmith/bestax-bulma';
import { COINS, type Coin } from '../data/coins';

export function CoinSelect({
  coin,
  label = 'Coin',
  onCoin,
}: {
  coin: Coin;
  label?: string;
  onCoin: (symbol: string) => void;
}) {
  const id = useId();
  return (
    <Field label={label} labelProps={{ htmlFor: id }}>
      <Select
        id={id}
        isFullwidth
        value={coin.symbol}
        onChange={event => onCoin(event.target.value)}
      >
        {COINS.map(({ symbol, name }) => (
          <option key={symbol} value={symbol}>
            {name} ({symbol})
          </option>
        ))}
      </Select>
    </Field>
  );
}
