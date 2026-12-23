import {
  Block,
  Checkbox,
  Stack,
  Switch,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { CheckoutSection } from '../blocks/checkout';
import { formatMoney } from '../blocks/store-kit';
import { GIFT_WRAP } from '../data/store';

export interface GiftChoice {
  isGift: boolean;
  wrap: boolean;
  hidePrices: boolean;
  note: string;
}

export const NO_GIFT: GiftChoice = {
  isGift: false,
  wrap: true,
  hidePrices: true,
  note: '',
};

const NOTE_LENGTH = 200;

/** The checkout's question about a gift: the wrap, the packing slip and a note. */
export function GiftOptions({
  n,
  value,
  onChange,
}: {
  n: number;
  value: GiftChoice;
  onChange: (next: GiftChoice) => void;
}) {
  return (
    <CheckoutSection n={n} title="Is it a gift?">
      <Switch
        color="primary"
        checked={value.isGift}
        onChange={event => onChange({ ...value, isGift: event.target.checked })}
      >
        This is a gift
      </Switch>
      {value.isGift && (
        <Block mt="4" mb="0">
          <Stack gap="3">
            <Checkbox
              checked={value.wrap}
              onChange={event =>
                onChange({ ...value, wrap: event.target.checked })
              }
            >
              {' '}
              Wrap it in a cloth bag and ribbon, {formatMoney(GIFT_WRAP)}
            </Checkbox>
            <Checkbox
              checked={value.hidePrices}
              onChange={event =>
                onChange({ ...value, hidePrices: event.target.checked })
              }
            >
              {' '}
              Leave the prices off the packing slip
            </Checkbox>
            <TextArea
              label="A note for the box"
              rows={2}
              maxLength={NOTE_LENGTH}
              value={value.note}
              onChange={event =>
                onChange({ ...value, note: event.target.value })
              }
              message={`${String(value.note.length)} of ${String(NOTE_LENGTH)}`}
            />
          </Stack>
        </Block>
      )}
    </CheckoutSection>
  );
}
