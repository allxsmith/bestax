import { Link as RouterLink, useLocation } from 'react-router';
import { Block, Button, Buttons, Icon } from '@allxsmith/bestax-bulma';
import { Middle } from '../composites/Middle';
import { PageTitle } from '../composites/PageTitle';
import { Terminal } from '../composites/Terminal';

export function NotFound() {
  const { pathname } = useLocation();
  return (
    <Middle>
      <PageTitle icon="link-slash" title="No recording for this route">
        We looked for this page and got nothing back. It may have moved.
      </PageTitle>
      <Block>
        <Terminal
          isDark
          title="404"
          command={[{ content: `tapewright replay GET ${pathname}` }]}
          output={[
            [
              { content: '✗ 404', type: 'tag' },
              { content: ' no recordings match this route', type: 'comment' },
            ],
          ]}
        />
      </Block>
      <Buttons isCentered>
        <Button as={RouterLink} to="/" color="primary">
          <Icon name="house" />
          <span>Back home</span>
        </Button>
        <Button as={RouterLink} to="/spot">
          <Icon name="ticket" />
          <span>Check your spot</span>
        </Button>
      </Buttons>
    </Middle>
  );
}
