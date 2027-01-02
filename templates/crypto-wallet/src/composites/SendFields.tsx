import type { ReactNode } from 'react';
import {
  Block,
  Button,
  Flex,
  Input,
  Paragraph,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form } from '@allxsmith/bestax-forms';
import { coins } from '../format.ts';
import { usePurse } from '../purse.tsx';
import { mostOf } from '../site.ts';
import type { Person } from '../wallet/types.ts';
import { CoinMark } from './marks.tsx';
import { coinKey, type Sending } from './useSend.ts';

const firstName = ({ name }: Person) => name.split(/[\s,]/)[0];

/** An address with the groups that differ from `other` marked. */
const Differing = ({
  address,
  other,
  isRight = false,
}: {
  address: string;
  other: string;
  isRight?: boolean;
}) => {
  const others = other.split('-');
  return (
    <Paragraph className="is-mono">
      {address.split('-').map((group, index) => (
        <span key={index}>
          {index > 0 && '-'}
          {group === others[index] ? (
            group
          ) : (
            <mark className={isRight ? 'is-right' : undefined}>{group}</mark>
          )}
        </span>
      ))}
    </Paragraph>
  );
};

/** Who to, what and how much. `onDone` runs when Enter finds nothing to fix. */
export function SendFields({
  sending,
  onDone,
  children,
}: {
  sending: Sending;
  onDone: () => void;
  /** Goes under the fields, in the form: its submit button, if it shows one. */
  children?: ReactNode;
}) {
  const { holdings, networks, people } = usePurse();
  const { form, holding, nearly, person, typed } = sending;
  const fee = networks.find(({ id }) => id === holding?.network)?.fee;

  if (!holdings.length)
    return (
      <Paragraph>
        There’s nothing here to send. The coins this account has are on a
        network that is switched off.
      </Paragraph>
    );

  const pick = ({ address, network }: Person) => {
    // A coin can't cross to another network, so the coin follows the address,
    // and goes first because the address is checked against it.
    const coin = holdings.find(each => each.network === network);
    if (holding?.network !== network && coin)
      form.setValue('coin', coinKey(coin));
    form.setValue('to', address, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <Form form={form} onSubmit={onDone} className="send-fields">
      <Input
        bind={form.field('to')}
        label="Who to"
        className="is-mono"
        color={nearly && 'danger'}
        placeholder="lw-"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        message={
          person
            ? `${person.name}, in your addresses`
            : typed
              ? 'Not in your addresses'
              : 'Paste an address, or pick somebody'
        }
      />
      {nearly ? (
        <Block className="look" role="alert">
          <Title as="h2">Look at the middle</Title>
          <Differing address={typed} other={nearly.address} />
          <Differing address={nearly.address} other={typed} isRight />
          <Paragraph>
            The top one is what you have here. The bottom one is {nearly.name}
            ’s. They start and end the same, which is how people are tricked.
          </Paragraph>
          <Button type="button" size="small" onClick={() => pick(nearly)}>
            Use {firstName(nearly)}’s address
          </Button>
        </Block>
      ) : (
        <Flex flexWrap="wrap" gap="1" className="picks">
          {people.map(each => (
            <Button
              key={each.id}
              type="button"
              isRounded
              size="small"
              color={each === person ? 'primary' : undefined}
              aria-pressed={each === person}
              onClick={() => pick(each)}
            >
              {each.name}
            </Button>
          ))}
        </Flex>
      )}
      <div className="what">
        <div>
          <Select
            bind={form.field('coin')}
            label="Coin"
            isExpanded
            isFullwidth
            iconLeft={holding && <CoinMark symbol={holding.symbol} size={26} />}
          >
            {holdings.map(each => (
              <option key={coinKey(each)} value={coinKey(each)}>
                {each.coin}
              </option>
            ))}
          </Select>
        </div>
        <div className="how-much">
          <Input
            bind={form.field('amount')}
            label="How much"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            message={
              holding && `You have ${coins(holding.amount, holding.symbol)}`
            }
          />
          {holding && (
            <Button
              type="button"
              color="ghost"
              size="small"
              aria-label={`Send everything you can, ${coins(mostOf(holding, fee), holding.symbol)}`}
              onClick={() =>
                form.setValue('amount', mostOf(holding, fee), {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
            >
              Everything
            </Button>
          )}
        </div>
      </div>
      <Input
        bind={form.field('note')}
        label="A note for yourself"
        placeholder="What it’s for"
        autoComplete="off"
      />
      {/* A form of several fields needs a submit button for Enter to work. */}
      {children ?? (
        <button type="submit" hidden>
          Read the slip
        </button>
      )}
    </Form>
  );
}
