import type { ComponentType } from 'react';
import { Markdown } from '@allxsmith/bestax-ai';
import { Box } from '@allxsmith/bestax-bulma';

const readers = new Map<string, ComponentType>();

/**
 * The page the side panel's Read tab shows for a document: its words set as
 * Markdown, as a letter reads on paper. It only ever draws text, so nothing
 * a reply wrote is run. One component is kept per text, so the panel keeps
 * the same one from render to render.
 */
export function readerFor(text: string): ComponentType {
  let Reader = readers.get(text);
  if (!Reader) {
    Reader = function DocumentReader() {
      return (
        <Box hasShadow={false} m="4" p="5">
          <Markdown content={text} />
        </Box>
      );
    };
    readers.set(text, Reader);
  }
  return Reader;
}
