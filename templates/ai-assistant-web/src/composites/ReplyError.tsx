import {
  Box,
  Button,
  Buttons,
  CopyButton,
  Flex,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { ChatMessageError } from '@allxsmith/bestax-ai';

/**
 * A reply that stopped partway: a Box in the danger color's soft shade that
 * says what happened and what was kept, with buttons to try again, carry on
 * from where it stopped, or copy the details.
 */
export function ReplyError({
  error,
  onRetry,
  onContinue,
}: {
  error?: ChatMessageError;
  onRetry?: () => void;
  onContinue?: () => void;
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
        <Icon name="triangle-exclamation" textColor="danger" mt="1" />
        <Flex flexDirection="column" flexGrow="1" style={{ minWidth: 0 }}>
          <Strong>The reply stopped partway</Strong>
          <Paragraph textSize="7" mt="1" mb="0">
            {error?.message ?? 'Something went wrong.'} What it wrote so far is
            kept above. Nothing was counted against your cap.
          </Paragraph>
          <Buttons mt="3" mb="0">
            {onRetry && (
              <Button size="small" color="primary" onClick={onRetry}>
                <Icon name="rotate-right" />
                <span>Try again</span>
              </Button>
            )}
            {onContinue && (
              <Button size="small" onClick={onContinue}>
                <Icon name="forward" />
                <span>Carry on from here</span>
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
