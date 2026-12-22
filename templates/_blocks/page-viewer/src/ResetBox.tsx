import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  Group,
  Icon,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';

// The way back to the demo as it started, which asks first. With accounts
// it says what becomes of them, and without any it speaks of none.
export function ResetBox({
  accounts = false,
  busy,
  waiting = false,
  onReset,
}: {
  accounts?: boolean;
  // While the reset runs, and while something else does.
  busy: boolean;
  waiting?: boolean;
  onReset(): void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <Box
      hasShadow={false}
      bgColor="danger"
      backgroundColorShade="soft"
      data-testid="viewer-reset"
    >
      <Group gap="2" alignItems="center" textColor="danger" mb="1">
        <Icon name="rotate-left" />
        <Strong textColor="danger" colorShade="bold">
          Start over
        </Strong>
      </Group>
      <Paragraph textSize="7" textColor="grey" mb="3">
        {accounts
          ? 'Clears every account you made, with its passkeys, sessions and messages, and puts the demo accounts back.'
          : 'Clears the messages, and puts the demo back to how it started.'}
      </Paragraph>
      <Button
        color="danger"
        isOutlined
        size="small"
        isLoading={busy}
        isDisabled={waiting}
        onClick={() => setAsking(true)}
      >
        <Icon name="rotate-left" />
        <span>Reset the demo</span>
      </Button>
      <Dialog
        isOpen={asking}
        type="danger"
        title="Reset the demo?"
        message={
          accounts ? (
            <>
              <Paragraph mb="2">
                This signs you out and clears every account you made, with its
                passkeys, sessions and messages. The demo accounts come back as
                new.
              </Paragraph>
              <Paragraph>
                Passkeys saved in your browser stay there. Signing in with one
                afterwards says it’s unknown, and the browser forgets it.
              </Paragraph>
            </>
          ) : (
            'This clears the messages and puts the demo back to how it started.'
          )
        }
        confirmText="Reset the demo"
        onConfirm={() => {
          setAsking(false);
          onReset();
        }}
        onCancel={() => setAsking(false)}
      />
    </Box>
  );
}
