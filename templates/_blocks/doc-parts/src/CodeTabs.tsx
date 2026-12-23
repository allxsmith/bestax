import { useSyncExternalStore } from 'react';
import { Box, CodeBlock, Tabs } from '@allxsmith/bestax-bulma';

export interface CodeSample {
  /** The tab's words, such as "Node" or "Python". */
  label: string;
  /** What the highlighter reads it as, such as `ts`. */
  language: string;
  code: string;
  highlightLines?: number[];
}

// The label last picked, shared by every CodeTabs on the site and kept
// between visits, so a reader picks their language once.
const KEY = 'docs-code';
const listeners = new Set<() => void>();
let picked: string | null | undefined;

function read(): string | null {
  if (picked === undefined) {
    try {
      picked = localStorage.getItem(KEY);
    } catch {
      // Storage is blocked, so the choice lasts until the page is left.
      picked = null;
    }
  }
  return picked;
}

/**
 * Picks a language in every CodeTabs that has it, by its tab's words. For a
 * link to a page's Python, say, from somewhere with no tabs.
 */
export function pickCode(label: string) {
  picked = label;
  try {
    localStorage.setItem(KEY, label);
  } catch {
    // As above.
  }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * One piece of code in each language it comes in. Picking a tab picks it in
 * every CodeTabs that has it. One without the reader's language shows its
 * first.
 */
export function CodeTabs({
  samples,
  showLineNumbers,
}: {
  samples: CodeSample[];
  showLineNumbers?: boolean;
}) {
  const label = useSyncExternalStore(subscribe, read, () => null);
  const at = Math.max(
    0,
    samples.findIndex(sample => sample.label === label)
  );
  return (
    <Box className="doc-panel is-flush doc-code-tabs">
      <Tabs
        size="small"
        value={at}
        onChange={index => pickCode(samples[index].label)}
      >
        <Tabs.List>
          {samples.map((sample, index) => (
            <Tabs.Tab key={sample.label} index={index}>
              {sample.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Content>
          {samples.map((sample, index) => (
            <Tabs.Content.Item key={sample.label} index={index}>
              <CodeBlock
                mb="0"
                code={sample.code}
                language={sample.language}
                highlightLines={sample.highlightLines}
                showLineNumbers={showLineNumbers}
              />
            </Tabs.Content.Item>
          ))}
        </Tabs.Content>
      </Tabs>
    </Box>
  );
}
