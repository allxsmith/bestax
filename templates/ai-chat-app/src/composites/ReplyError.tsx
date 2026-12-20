import {
  Box,
  Button,
  Buttons,
  CopyButton,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { ChatMessageError } from '@allxsmith/bestax-ai';

/**
 * A reply that stopped partway: a Box in the danger color's soft shade that
 * says what happened and what was kept, with the code, and buttons to try
 * again, try again on the fastest model, or copy the details.
 */
export function ReplyError({
  error,
  onRetry,
  onRetryFaster,
}: {
  error?: ChatMessageError;
  onRetry?: () => void;
  onRetryFaster?: () => void;
}) {
  const details = [error?.code, error?.message].filter(Boolean).join(': ');
  return (
    <Box
      hasShadow={false}
      bgColor="danger"
      backgroundColorShade="soft"
      p="4"
      mt="3"
      mb="0"
      role="alert"
    >
      <Flex gap="3" alignItems="flex-start">
        <Icon name="circle-exclamation" textColor="danger" mt="1" />
        <Flex flexDirection="column" flexGrow="1" style={{ minWidth: 0 }}>
          <Strong>The reply stopped partway</Strong>
          <Paragraph textSize="7" mt="1" mb="0">
            {error?.message ?? 'Something went wrong.'} What arrived is kept
            above, and a retry starts again from your message.
          </Paragraph>
          {error?.code && (
            <Span textSize="7" textColor="grey" fontFamily="code" mt="2">
              {error.code}
            </Span>
          )}
          <Buttons mt="3" mb="0">
            {onRetry && (
              <Button size="small" color="primary" onClick={onRetry}>
                <Icon name="rotate-right" />
                <span>Retry</span>
              </Button>
            )}
            {onRetryFaster && (
              <Button size="small" onClick={onRetryFaster}>
                <Icon name="bolt" />
                <span>Retry with Kestrel</span>
              </Button>
            )}
            <CopyButton
              value={details}
              size="small"
              labels={{ copy: 'Copy details' }}
            />
          </Buttons>
        </Flex>
      </Flex>
    </Box>
  );
}
