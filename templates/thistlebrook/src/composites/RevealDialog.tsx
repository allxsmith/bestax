// The virtual card, shown after a fresh check: the number to copy, and a
// countdown to when it hides itself again.
import { useEffect, useState } from 'react';
import {
  Button,
  Column,
  Columns,
  CopyButton,
  Flex,
  Span,
} from '@allxsmith/bestax-bulma';
import { AccountDialog } from '../blocks/auth-kit/components/AccountDialog.tsx';
import { Callout, Figure } from '../blocks/fintech-kit';
import type { CardDesign } from '../scenes/card-art';
import { CardFace } from './CardFace';

const SECONDS = 60;

export function RevealDialog({
  card,
  design,
  holder,
  onClose,
}: {
  card: { number: string; expiry: string; code: string };
  design: CardDesign;
  holder: string;
  onClose: () => void;
}) {
  const [left, setLeft] = useState(SECONDS);
  useEffect(() => {
    const timer = setInterval(() => setLeft(was => was - 1), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (left <= 0) onClose();
  }, [left, onClose]);
  return (
    <AccountDialog
      icon="eye"
      title="The virtual card"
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
      <CardFace virtual design={design} holder={holder} number={card.number} />
      <Columns isMultiline isMobile mt="4">
        <Column size="full">
          <Row label="Card number" value={card.number} />
        </Column>
        <Column size="half">
          <Row label="Expires" value={card.expiry} />
        </Column>
        <Column size="half">
          <Row label="Security code" value={card.code} />
        </Column>
      </Columns>
      <Callout color="warning" icon="flask">
        A demo number in a range no card uses. It works nowhere.
      </Callout>
    </AccountDialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Flex justifyContent="space-between" alignItems="center" gap="2">
      <Figure label={label} value={value} />
      <CopyButton
        value={value}
        size="small"
        showLabel={false}
        labels={{ copy: `Copy the ${label.toLowerCase()}` }}
      />
    </Flex>
  );
}
