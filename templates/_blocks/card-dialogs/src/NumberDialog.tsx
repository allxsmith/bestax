// A card's number, shown once the page has checked who's asking: each part to
// copy, and a countdown to when it hides itself again.
import { useEffect, useState, type ReactNode } from 'react';
import {
  Button,
  Column,
  Columns,
  CopyButton,
  Flex,
  Span,
} from '@allxsmith/bestax-bulma';
import { AccountDialog } from '../auth-kit/components/AccountDialog.tsx';
import { Callout, Figure } from '../fintech-kit';

/** What a card's holder needs to pay with it, as it's written on the card. */
export interface CardNumber {
  number: string;
  expiry: string;
  code: string;
}

const SECONDS = 60;

export function NumberDialog({
  card,
  title = 'The virtual card',
  children,
  onClose,
}: {
  card: CardNumber;
  title?: string;
  /** The card's drawing, with its number on it. */
  children?: ReactNode;
  /**
   * Called when it's closed and when its minute is up. The page takes the
   * number off then, out of its own state too.
   */
  onClose: () => void;
}) {
  // Counted from the time it began, since a tab out of sight or a laptop asleep
  // holds a timer back, and looked at again as the page comes back into sight.
  // By two clocks, whichever is further on: the computer's can be set back, and
  // the page's may stop while a laptop is asleep.
  const [[began, start]] = useState(() => [Date.now(), performance.now()]);
  const [left, setLeft] = useState(SECONDS);
  useEffect(() => {
    const look = (step: number) =>
      setLeft(was =>
        Math.min(
          was - step,
          SECONDS - Math.floor((Date.now() - began) / 1000),
          SECONDS - Math.floor((performance.now() - start) / 1000)
        )
      );
    const back = () => look(0);
    const timer = setInterval(() => look(1), 1000);
    document.addEventListener('visibilitychange', back);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', back);
    };
  }, [began, start]);
  useEffect(() => {
    if (left <= 0) onClose();
  }, [left, onClose]);
  return (
    <AccountDialog
      icon="eye"
      title={title}
      onClose={onClose}
      footer={
        <Flex
          justifyContent="space-between"
          alignItems="center"
          gap="3"
          flexGrow="1"
        >
          <Span role="timer" textColor="grey">
            Hides in 0:{String(Math.max(left, 0)).padStart(2, '0')}
          </Span>
          <Button color="primary" onClick={onClose}>
            Hide now
          </Button>
        </Flex>
      }
    >
      {children}
      <Columns isMultiline isMobile mt="4">
        <Column size="full">
          <Row label="Card number" value={card.number} copy="card number" />
        </Column>
        <Column size="half">
          <Row label="Expires" value={card.expiry} copy="expiry date" />
        </Column>
        <Column size="half">
          <Row label="Security code" value={card.code} copy="security code" />
        </Column>
      </Columns>
      <Callout color="warning" icon="flask">
        A demo number in a range no card uses. It works nowhere.
      </Callout>
    </AccountDialog>
  );
}

function Row({
  label,
  value,
  copy,
}: {
  label: string;
  value: string;
  /** What the copy button calls it. */
  copy: string;
}) {
  return (
    <Flex justifyContent="space-between" alignItems="center" gap="2">
      <Figure label={label} value={value} />
      <CopyButton
        value={value}
        size="small"
        showLabel={false}
        labels={{ copy: `Copy the ${copy}` }}
      />
    </Flex>
  );
}
