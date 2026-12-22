// The components the side panel's Preview can show, by the name a file
// change gives. They are the app's own, built here and imported: the preview
// never renders code a model wrote. In a real app, register your own
// components here, or run a model's code on a sandboxed origin of its own.
import { useRef, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Span,
  Strong,
  Tag,
  Tags,
} from '@allxsmith/bestax-bulma';

/**
 * The drafted card, as its code in chat/code.ts has it. Add seats adds five,
 * so the card shows both of its states.
 */
function Seats({
  plan,
  billing,
  used,
  seats: atFirst,
}: {
  plan: string;
  billing: string;
  used: number;
  seats: number;
}) {
  const [seats, setSeats] = useState(atFirst);
  const share = Math.round((used / seats) * 100);
  const tight = share >= 90;
  // Add seats goes once there's room, so the focus moves to the new count.
  const countRef = useRef<HTMLDivElement>(null);
  return (
    <Flex
      flexDirection="column"
      gap="2"
      style={{ width: '100%', maxWidth: '22rem' }}
    >
      <Span textSize="7" textWeight="semibold" textColor="grey">
        {tight ? 'Over 90%' : 'Under 90%'}
      </Span>
      <Box mb="0">
        <Flex justifyContent="space-between" alignItems="flex-start" gap="3">
          <Span>
            <Span
              display="block"
              textSize="7"
              textWeight="semibold"
              textColor="grey"
            >
              SEATS
            </Span>
            <Strong textSize="5">{plan}</Strong>
          </Span>
          <Tag mb="0">{billing}</Tag>
        </Flex>
        <Flex
          ref={countRef}
          tabIndex={-1}
          justifyContent="space-between"
          textSize="7"
          mt="4"
          mb="2"
        >
          <Span>
            <Strong>{used}</Strong> of {seats} seats used
          </Span>
          <Span textColor="grey">{share}%</Span>
        </Flex>
        <Progress
          value={share}
          max={100}
          color={tight ? 'warning' : 'primary'}
          size="small"
          mb="4"
        />
        <Flex justifyContent="space-between" alignItems="center" gap="2">
          {tight ? (
            <Tag color="warning" isLight mb="0">
              <Icon name="triangle-exclamation" size="small" />
              <span>{seats - used} seats left</span>
            </Tag>
          ) : (
            <Span textSize="7" textColor="grey">
              {seats - used} seats left
            </Span>
          )}
          {tight && (
            <Button
              size="small"
              color="primary"
              onClick={() => {
                setSeats(seats + 5);
                countRef.current?.focus({ preventScroll: true });
              }}
            >
              <Icon name="plus" />
              <span>Add seats</span>
            </Button>
          )}
        </Flex>
      </Box>
    </Flex>
  );
}

/** UsageMeter, in both of its states. */
function UsageMeterPreview() {
  return (
    <>
      <Seats plan="Team plan" billing="Billed yearly" used={18} seats={20} />
      <Seats plan="Starter plan" billing="Monthly" used={4} seats={10} />
    </>
  );
}

const STATUSES = [
  { color: 'info', icon: 'receipt', label: 'Placed' },
  { color: 'warning', icon: 'box', label: 'Packed' },
  { color: 'primary', icon: 'truck', label: 'Shipped' },
  { color: 'success', icon: 'circle-check', label: 'Delivered' },
] as const;

/** StatusBadge, for each of an order's four statuses. */
function StatusBadgePreview() {
  return (
    <Box mb="0">
      <Paragraph textSize="7" textColor="grey" mb="3">
        An order's status, in a table row or on its page
      </Paragraph>
      <Tags mb="0">
        {STATUSES.map(status => (
          <Tag key={status.label} color={status.color} isLight isRounded mb="0">
            <Icon name={status.icon} size="small" />
            <span>{status.label}</span>
          </Tag>
        ))}
      </Tags>
    </Box>
  );
}

export const PREVIEWS = {
  UsageMeter: UsageMeterPreview,
  StatusBadge: StatusBadgePreview,
};
