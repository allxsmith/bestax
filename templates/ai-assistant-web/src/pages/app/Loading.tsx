import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Flex,
  Loader,
  Loading as LoadingCover,
  Paragraph,
  Skeleton,
  Stack,
} from '@allxsmith/bestax-bulma';
import { DocPage } from '../../composites/app/Page.tsx';

/** How long the cover stays over the page before the skeleton shows alone. */
const COVER_MS = 1200;

/**
 * What the app shows while a person's chats load: a cover with a spinner
 * for the first moment, then the page's shape in skeletons, with a line
 * that says what is happening. The demo's chats are already here, so this
 * page only shows the state.
 */
export function Loading() {
  const [covered, setCovered] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setCovered(false), COVER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <DocPage width="54rem">
      <Flex alignItems="center" gap="3" mb="5" role="status">
        <Loader textSize="4" aria-hidden="true" />
        <Paragraph textSize="5" textWeight="semibold" mb="0">
          Loading your chats
        </Paragraph>
      </Flex>

      <Box className="is-outlined" relative aria-busy="true">
        <LoadingCover active={covered}>Fetching the newest</LoadingCover>
        <Stack gap="5">
          {[4, 3, 4, 2, 3].map((lines, index) => (
            <Flex key={index} gap="3" alignItems="flex-start">
              <Skeleton
                variant="block"
                style={{ width: '2.5rem', height: '2.5rem', flexShrink: 0 }}
              />
              <Block mb="0" style={{ flex: '1 1 0', minWidth: 0 }}>
                <Skeleton variant="lines" lines={lines} />
              </Block>
            </Flex>
          ))}
        </Stack>
      </Box>

      <Paragraph textSize="7" textColor="grey" mt="4">
        This is the demo's loading state, shown for as long as you stay.{' '}
        <Link to="/app/chats">See the chats themselves</Link>.
      </Paragraph>
    </DocPage>
  );
}
