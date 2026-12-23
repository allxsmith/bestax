// A card form for a demo. It takes the test numbers in ./cards and no other:
// a digit that would start a real number is dropped as it's typed, and the
// field says why. The page checks the card with `checkTestCard` and acts on
// the outcome its number stands for.
//
// Built from bestax-bulma. Icons are Font Awesome's, and none is a card
// network's mark.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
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
  caretAfter,
  formatCardNumber,
  editExpiry,
  editNumber,
  pastedNumber,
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
  // how many in a row, and the state of the form they were refused in. A
  // refusal is said until the next edit is taken, the form is sent, or the
  // page changes the number, whichever is first. It stays when the field is
  // left, since taking its line away then would move the button being clicked.
  const checked = `${value.number}|${problems.number ?? ''}|${problems.expiry ?? ''}|${problems.code ?? ''}`;
  const [refusal, setRefusal] = useState({ count: 0, checked });
  const refusals = refusal.checked === checked ? refusal.count : 0;
  const refused = refusals > 0;
  const refuse = (cut: boolean) =>
    setRefusal({ count: cut ? refusals + 1 : 0, checked });
  // Sending the form checks the card, and that check speaks from then on.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = rootRef.current?.closest('form');
    const clear = () => setRefusal({ count: 0, checked: '' });
    form?.addEventListener('submit', clear);
    return () => form?.removeEventListener('submit', clear);
  }, []);
  const numberProblem = refused ? REFUSED : problems.number;

  // Where the number's caret belongs once the edit in hand is drawn.
  const caretRef = useRef<{ input: HTMLInputElement; at: number }>(undefined);
  useLayoutEffect(() => {
    const place = caretRef.current;
    caretRef.current = undefined;
    if (place && document.activeElement === place.input)
      place.input.setSelectionRange(place.at, place.at);
  });

  const problem = (text?: string) => ({
    message: text,
    messageColor: 'danger' as const,
    color: text ? ('danger' as const) : undefined,
    'aria-invalid': text ? true : undefined,
  });

  return (
    <div ref={rootRef}>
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
          const input = event.target;
          const typed = input.value;
          const { inputType } = event.nativeEvent as InputEvent;
          const edit = editNumber(typed, value.number, inputType);
          const cut = edit.refused;
          const all = typed.replace(/\D/g, '');
          let digits = edit.digits;
          // The digits before the caret, as the browser left it.
          let ahead = typed
            .slice(0, input.selectionStart ?? typed.length)
            .replace(/\D/g, '').length;
          if (inputType?.startsWith('delete') && all === value.number) {
            // Only a group's space was deleted, which the spacing puts
            // back: Delete takes the digit after it, and Backspace the
            // digit before it, so neither key stops at a space.
            const at = inputType.endsWith('Forward') ? ahead : ahead - 1;
            if (at >= 0 && at < all.length) {
              digits = takeDigits(all.slice(0, at) + all.slice(at + 1)).digits;
              ahead = at;
            }
          } else if (cut || (digits === value.number && all.length > 16)) {
            // Digits typed at the caret and not taken: it stays before them.
            ahead -= Math.max(0, all.length - value.number.length);
          }
          // The number is spaced again as it's drawn, which sends the caret
          // to the end. It goes back after the digits it stood after.
          const kept = cut ? value.number : digits;
          caretRef.current = {
            input,
            at: caretAfter(Math.min(kept.length, Math.max(0, ahead))),
          };
          refuse(cut);
          if (!cut) onChange({ ...value, number: digits });
        }}
        onPaste={event => {
          // A whole test number pasted in takes the field's place, wherever
          // the caret is and whatever the field held.
          const whole = pastedNumber(event.clipboardData.getData('text'));
          if (!whole) return;
          event.preventDefault();
          refuse(false);
          onChange({ ...value, number: whole });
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
            onChange={event =>
              onChange({
                ...value,
                expiry: editExpiry(event.target.value, value.expiry),
              })
            }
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
