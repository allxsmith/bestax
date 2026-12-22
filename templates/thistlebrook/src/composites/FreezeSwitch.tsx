// The switch that freezes the card, on the bank's home and on the card's own
// page. Freezing is instant and undone the same way, so it asks nothing.
import { Block, Paragraph, Switch } from '@allxsmith/bestax-bulma';
import { bankApi } from '../api';
import { useChange } from './useChange';

export function FreezeSwitch({
  frozen,
  children,
}: {
  frozen: boolean;
  /** The switch's own words, when the page doesn't say them beside it. */
  children?: string;
}) {
  const { busy, error, run } = useChange();
  return (
    <Block mb="0">
      <Switch
        checked={frozen}
        color="info"
        aria-label={children ? undefined : 'Freeze this card'}
        onChange={event => {
          const { checked } = event.target;
          // Left enabled while it saves, so the focus stays on it.
          if (!busy) void run(() => bankApi.freeze(checked));
        }}
      >
        {children}
      </Switch>
      {error && (
        <Paragraph
          role="alert"
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
        >
          {error}
        </Paragraph>
      )}
    </Block>
  );
}
