import type { ReactNode } from 'react';
import { Button, Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { usePalette } from '../palette.ts';
import { useDoor } from '../purse.tsx';
import { ClaspPurse } from '../scenes/clasp-purse';
import { SceneButton } from '../scenes/scene-kit';
import { useWork } from './useWork.ts';

/**
 * The purse while it's shut. Opening it is the wallet's own work, so a real
 * one asks for a password or a fingerprint in its `unlock`, and this page
 * never sees either.
 */
export function ShutPurse({
  children,
  onOpen,
  titleAs = 'h1',
  hasIcon = false,
}: {
  children: ReactNode;
  /** Runs once the purse is open. */
  onOpen?: () => void;
  titleAs?: 'h1' | 'p';
  hasIcon?: boolean;
}) {
  const { reload, wallet } = useDoor();
  const { running, problem, run } = useWork();
  const palette = usePalette();
  return (
    <div className="shut">
      <SceneButton
        label="Click the purse’s clasp"
        says="The clasp clicks, and a coin looks out and ducks back in"
        glow={palette.glow}
      >
        <ClaspPurse palette={palette} />
      </SceneButton>
      <Title as={titleAs}>Your purse is shut</Title>
      <Paragraph>{children}</Paragraph>
      {problem && (
        <Paragraph role="alert" className="is-wrong">
          {problem}
        </Paragraph>
      )}
      <Button
        color="primary"
        isLoading={Boolean(running)}
        onClick={async () => {
          const isDone = await run('unlock', async () => {
            await wallet.unlock();
            await reload();
          });
          if (isDone) onOpen?.();
        }}
      >
        {hasIcon && <Icon name="key" />}
        <span>Unlock the demo</span>
      </Button>
    </div>
  );
}
