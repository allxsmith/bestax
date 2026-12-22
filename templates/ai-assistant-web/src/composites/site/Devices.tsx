import type { ReactNode } from 'react';
import {
  Box,
  Flex,
  ListItem,
  Paragraph,
  Span,
  Strong,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Mark } from '../Brand.tsx';
import { ThinkingMark } from '../ThinkingMark.tsx';

/** A chat as the phone app shows it, in a frame drawn as a phone. */
export function PhoneDrawing() {
  return (
    <Box
      hasShadow={false}
      p="4"
      mb="0"
      mx="auto"
      textAlign="left"
      style={{
        maxWidth: '15rem',
        border: '4px solid var(--bulma-text-strong)',
        borderRadius: '1.75rem',
      }}
    >
      <Flex alignItems="center" gap="2" mb="4">
        <Mark size={24} />
        <Strong textSize="7">Skimstone</Strong>
      </Flex>
      <Flex justifyContent="flex-end" mb="4">
        <Box
          hasShadow={false}
          bgColor="scheme-main-ter"
          px="3"
          py="2"
          mb="0"
          textSize="7"
          radius="large"
        >
          What can I cook with leeks and lentils?
        </Box>
      </Flex>
      <Flex alignItems="center" gap="2" mb="2">
        <ThinkingMark size={14} />
        <Span textSize="7" textColor="grey">
          Thought for 4 seconds
        </Span>
      </Flex>
      <Paragraph textSize="7" mb="2">
        A leek and lentil soup with lemon, in about 40 minutes. You’ll need:
      </Paragraph>
      <UnorderedList textSize="7" ml="5" mb="4" style={{ listStyle: 'disc' }}>
        <ListItem>2 leeks, 1 cup of lentils</ListItem>
        <ListItem>Stock, garlic and a lemon</ListItem>
      </UnorderedList>
      <Box
        hasShadow={false}
        className="is-outlined"
        radius="rounded"
        px="4"
        py="2"
        mb="0"
        textSize="7"
        textColor="grey"
      >
        Ask anything
      </Box>
    </Box>
  );
}

/**
 * A laptop or a browser window, drawn in the page's own colors, with what
 * it shows inside. Drawn for this template: no photo and no real device.
 */
export function ScreenDrawing({
  kind,
  children,
}: {
  kind: 'computer' | 'browser';
  children: ReactNode;
}) {
  return (
    <div>
      <Box
        hasShadow={false}
        p="0"
        mb="0"
        overflow="hidden"
        style={{
          border: '4px solid var(--bulma-text-strong)',
          borderRadius: '0.75rem',
        }}
      >
        {kind === 'browser' && (
          <Box
            hasShadow={false}
            radius="radiusless"
            mb="0"
            display="flex"
            alignItems="center"
            gap="2"
            px="3"
            py="2"
            bgColor="scheme-main-bis"
          >
            <Box
              hasShadow={false}
              radius="rounded"
              px="3"
              py="1"
              mb="0"
              textSize="7"
              textColor="grey"
              style={{ flex: 1 }}
            >
              harrowbyrowing.example/accounts
            </Box>
            <Mark size={20} />
          </Box>
        )}
        <Box
          hasShadow={false}
          radius="radiusless"
          p="4"
          mb="0"
          textAlign="left"
        >
          {children}
        </Box>
      </Box>
      {kind === 'computer' && (
        <svg
          viewBox="0 0 320 14"
          width="100%"
          aria-hidden="true"
          style={{ display: 'block' }}
        >
          <path
            d="M0 0h320l-14 10a8 8 0 0 1-5 2H19a8 8 0 0 1-5-2z"
            fill="var(--bulma-text-strong)"
          />
          <rect
            x="130"
            y="0"
            width="60"
            height="4"
            rx="2"
            fill="var(--bulma-scheme-main)"
          />
        </svg>
      )}
    </div>
  );
}
