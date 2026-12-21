// A card form for a demo. It takes the test numbers in ./cards and no other:
// a digit that would start a real number is dropped as it's typed, and the
// field says why. The page checks the card with `checkTestCard` and acts on
// the outcome its number stands for.
//
// Built from bestax-bulma. Icons are Font Awesome's, and none is a card
// network's mark.
import { useId, useState } from 'react';
import {
  Box,
  Column,
  Columns,
  CopyButton,
  Flex,
  Icon,
  Input,
  Media,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  TEST_CARDS,
  formatCardNumber,
  formatExpiry,
  takeDigits,
  type CardProblems,
  type CardValue,
  type TestCard,
} from './cards';

export * from './cards';

const REFUSED =
  "That's not a demo number. Real card numbers are refused at the first digit, so a whole one never gets typed here. Use one of the test numbers below.";

export interface TestCardFieldProps {
  /** The card so far. Start from `EMPTY_CARD`. */
  value: CardValue;
  onChange: (value: CardValue) => void;
  /** The problems `checkTestCard` found, once the visitor has tried to send. */
  problems?: CardProblems;
  /** The test numbers listed, worded for the template. `TEST_CARDS` when left out. */
  cards?: TestCard[];
  /**
   * The "Demo, no real money" notice above the fields. Leave it on unless
   * the page around the form already says it.
   */
  notice?: boolean;
  /** Prefixes the fields' ids (`<id>-number`, `-expiry`, `-code`). */
  id?: string;
}

/** The card number, its expiry and its code, with the test numbers to use. */
export function TestCardField({
  value,
  onChange,
  problems = {},
  cards = TEST_CARDS,
  notice = true,
  id: given,
}: TestCardFieldProps) {
  const ownId = useId();
  const id = given ?? ownId;
  // A refused digit never reaches `value`, so the field keeps the fact here:
  // how many in a row, none once a digit is taken.
  const [refusals, setRefusals] = useState(0);
  const refused = refusals > 0;
  const numberProblem = refused ? REFUSED : problems.number;

  const problem = (text?: string) => ({
    message: text,
    messageColor: 'danger' as const,
    color: text ? ('danger' as const) : undefined,
    'aria-invalid': text ? true : undefined,
  });

  return (
    <div>
      {notice && (
        <Box
          hasShadow={false}
          bgColor="warning"
          backgroundColorShade="soft"
          p="4"
          mb="4"
        >
          <Media>
            <Media.Left>
              <Icon name="flask" textColor="warning" colorShade="bold" />
            </Media.Left>
            <Media.Content>
              <Paragraph
                textColor="warning"
                colorShade="bold"
                textWeight="semibold"
              >
                Demo, no real money
              </Paragraph>
              <Paragraph>
                This form takes the demo's test numbers only, and nothing you
                type leaves your browser.
              </Paragraph>
            </Media.Content>
          </Media>
        </Box>
      )}

      {/* No browser offers a saved card here: the field takes none. */}
      <Input
        id={`${id}-number`}
        label="Card number"
        iconLeftName="credit-card"
        inputMode="numeric"
        autoComplete="off"
        placeholder="0000 0000 0000 0000"
        required
        value={formatCardNumber(value.number)}
        onChange={event => {
          // A refused edit leaves the number as it was, so a slip inside a
          // number already typed doesn't cost the rest of it.
          const { digits, refused: cut } = takeDigits(event.target.value);
          setRefusals(count => (cut ? count + 1 : 0));
          if (!cut) onChange({ ...value, number: digits });
        }}
        {...problem(numberProblem)}
      />
      {/* Said aloud each time a digit is dropped, since the field itself
          stays as it was. A status is read when its words change, so every
          other refusal ends in a space no one hears. */}
      <Span visibility="sr-only" role="status">
        {refused ? `${REFUSED}${refusals % 2 ? '' : '\u00a0'}` : ''}
      </Span>

      <Columns isMobile mt="1">
        <Column size="half">
          <Input
            id={`${id}-expiry`}
            label="Expires"
            inputMode="numeric"
            autoComplete="off"
            placeholder="MM / YY"
            required
            value={value.expiry}
            onChange={event => {
              // Deleting back over the " / " takes the month's last digit.
              const typed = event.target.value;
              const shorter = typed.length < value.expiry.length;
              onChange({
                ...value,
                expiry:
                  shorter && /^\d{2} \/?$/.test(typed)
                    ? typed.slice(0, 1)
                    : formatExpiry(typed),
              });
            }}
            {...problem(problems.expiry)}
          />
        </Column>
        <Column size="half">
          <Input
            id={`${id}-code`}
            label="Security code"
            inputMode="numeric"
            autoComplete="off"
            placeholder="3 digits"
            required
            value={value.code}
            onChange={event =>
              onChange({
                ...value,
                code: event.target.value.replace(/\D/g, '').slice(0, 3),
              })
            }
            {...problem(problems.code)}
          />
        </Column>
      </Columns>

      <Box hasShadow={false} bgColor="scheme-main-bis" p="4" mb="0">
        <Paragraph textWeight="semibold" mb="2">
          <Icon name="vial" textColor="primary" colorShade="on-scheme" /> Test
          numbers
        </Paragraph>
        {cards.map(card => (
          <Flex
            key={card.number}
            alignItems="center"
            justifyContent="space-between"
            gap="3"
            py="1"
          >
            <Flex flexWrap="wrap" columnGap="3" alignItems="baseline">
              <Span textWeight="semibold" fontFamily="monospace">
                {formatCardNumber(card.number)}
              </Span>
              <Span textColor="grey">{card.label}</Span>
            </Flex>
            <CopyButton
              value={formatCardNumber(card.number)}
              showLabel={false}
              size="small"
              labels={{
                copy: `Copy ${formatCardNumber(card.number)}`,
                copied: 'Copied',
              }}
            />
          </Flex>
        ))}
        <Paragraph textSize="7" textColor="grey" mt="2">
          Any future date and any three digits.
        </Paragraph>
      </Box>
    </div>
  );
}
