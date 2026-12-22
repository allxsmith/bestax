import {
  Box,
  Button,
  Flex,
  Icon,
  Span,
  Strong,
  Tag,
} from '@allxsmith/bestax-bulma';
import { diffCounts, diffLines } from '../blocks/chat-panel';
import type { FileChangeData } from '../chat/parts.ts';

/**
 * A file a reply changed: a bordered Box with its icon, its name and folder,
 * how many lines it added and removed, and a button that opens it in the
 * side panel.
 */
export function FileChangeCard({
  change,
  showing,
  onOpen,
}: {
  change: FileChangeData;
  showing: boolean;
  onOpen: () => void;
}) {
  const name = change.path.split('/').pop() ?? change.path;
  const folder = change.path.slice(0, -name.length - 1);
  const last = change.versions.length - 1;
  const counts =
    !change.isNew && last > 0
      ? diffCounts(diffLines(change.versions[last - 1], change.versions[last]))
      : {
          added: change.versions[last]?.trimEnd().split('\n').length ?? 0,
          removed: 0,
        };
  return (
    <Box
      hasShadow={false}
      p="2"
      mb="2"
      display="flex"
      alignItems="center"
      gap={3}
      // A bordered card, in the primary while the panel shows it: no helper
      // draws a border in a color.
      style={{
        border: `1px solid var(${showing ? '--bulma-primary' : '--bulma-border'})`,
      }}
    >
      <Icon
        name="file-code"
        size="large"
        textColor="grey"
        radius="normal"
        // The scheme's third shade, which Icon's helpers don't paint.
        style={{ background: 'var(--bulma-scheme-main-ter)' }}
      />
      <Flex flexDirection="column" flexGrow="1" style={{ minWidth: 0 }}>
        {/* On a phone the tag goes under the name, and a long name breaks,
            so neither runs under the button. No helper breaks a word. */}
        <Flex alignItems="center" flexWrap="wrap" gap={2}>
          <Strong
            fontFamily="code"
            textSize="7"
            style={{ overflowWrap: 'anywhere' }}
          >
            {name}
          </Strong>
          {change.isNew && (
            <Tag color="success" isLight mb="0">
              New
            </Tag>
          )}
        </Flex>
        <Span textSize="7" textColor="grey">
          {folder} ·{' '}
          <Span
            textColor="success"
            colorShade="on-scheme"
            textWeight="semibold"
          >
            +{counts.added}
          </Span>
          {counts.removed > 0 && (
            <>
              {' '}
              <Span
                textColor="danger"
                colorShade="on-scheme"
                textWeight="semibold"
              >
                −{counts.removed}
              </Span>
            </>
          )}
        </Span>
      </Flex>
      <Button
        size="small"
        color={showing ? 'primary' : undefined}
        isOutlined={showing}
        onClick={onOpen}
      >
        <Icon name={showing ? 'eye' : 'up-right-from-square'} />
        <span>{showing ? 'Showing' : 'Open'}</span>
        <Span visibility="sr-only"> {name} in the side panel</Span>
      </Button>
    </Box>
  );
}
