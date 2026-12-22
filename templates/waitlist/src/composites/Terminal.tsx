import { useMemo } from 'react';
import {
  CodeBlock,
  CopyButton,
  type CodeBlockToken,
} from '@allxsmith/bestax-bulma';

/** A line of output, as runs of text, each with the color its type takes. */
export type Line = CodeBlockToken[];

/**
 * What a command printed, in a CodeBlock. The lines come already split into
 * colored runs, so its highlighter hands them over as they are. The button
 * copies the command, which is what a reader wants, and not its output.
 */
export function Terminal({
  title,
  command,
  output,
  isDark,
  ...marks
}: {
  title: string;
  command: Line;
  output: Line[];
  /** Keeps the terminal dark on a light page. */
  isDark?: boolean;
  /** The lines of a diff, counting the command as the first. */
  highlightLines?: number[];
  addedLines?: number[];
  removedLines?: number[];
}) {
  const { code, tokenize } = useMemo(() => {
    const lines = [
      [{ content: '$ ', type: 'comment' as const }, ...command],
      ...output,
    ];
    return {
      code: lines
        .map(line => line.map(({ content }) => content).join(''))
        .join('\n'),
      tokenize: () => ({ lines }),
    };
  }, [command, output]);
  return (
    <div data-theme={isDark ? 'dark' : undefined} className="tape-terminal">
      <CodeBlock
        title={title}
        language="shell"
        code={code}
        highlighter={tokenize}
        showCopyButton={false}
        actions={
          <CopyButton
            value={command.map(({ content }) => content).join('')}
            showLabel={false}
            size="small"
            labels={{ copy: 'Copy the command' }}
          />
        }
        {...marks}
      />
    </div>
  );
}
