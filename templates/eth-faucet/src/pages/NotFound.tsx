import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { Button, Buttons, Container } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';
import { usePalette } from '../palette.ts';
import { Kingfisher } from '../scenes/kingfisher';
import { SceneButton } from '../scenes/scene-kit';

export function NotFound({
  title = 'Nothing comes out of this one',
  children = 'There’s no page at this address.',
}: {
  title?: string;
  children?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <Container className="well lost">
      <div>
        <PageHead title={title}>{children}</PageHead>
        <Buttons>
          <Button as={RouterLink} to="/" color="primary">
            Back to the faucet
          </Button>
          <Button as={RouterLink} to="/claims">
            Every claim
          </Button>
        </Buttons>
      </div>
      <div className="lost-bird">
        <SceneButton
          label="Say hello to the kingfisher"
          says="The kingfisher hops, and a drop falls from the tap"
          glow={palette.glow}
        >
          <Kingfisher palette={palette} label="" />
        </SceneButton>
      </div>
    </Container>
  );
}
