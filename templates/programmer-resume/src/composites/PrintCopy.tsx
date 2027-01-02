import { useEffect, useRef } from 'react';
import type { Pick } from '../data/pick';
import { FirstSheet, SecondSheet } from './Sheets';
import { FindContext } from './hooks';

/**
 * How many lines a page holds. The print styles set a line at 20.54 pixels
 * and the margins at 0.55 inches, so this is what's left of US Letter, the
 * shorter of the two common sizes, and A4 has lines to spare.
 */
export const PAGE_LINES = 46;
const LINE = 20.54;

/**
 * What comes out of the printer, whichever view is on screen. It's in the page
 * all along, out of sight and at the width of the paper, so the display on the
 * printer can count its lines before anyone prints.
 */
export function PrintCopy({
  pick,
  onLines,
}: {
  pick: Pick;
  /** The lines on each sheet, whenever that changes. */
  onLines: (lines: number[]) => void;
}) {
  const copyRef = useRef<HTMLDivElement>(null);
  const { pages } = pick;
  useEffect(() => {
    const sheets = [...(copyRef.current?.children ?? [])];
    const sizes = new ResizeObserver(() =>
      onLines(
        // A tenth of a line is the browser's rounding, not another line.
        sheets.map(sheet =>
          Math.ceil(sheet.getBoundingClientRect().height / LINE - 0.1)
        )
      )
    );
    for (const sheet of sheets) sizes.observe(sheet);
    return () => sizes.disconnect();
  }, [pages, onLines]);
  return (
    <FindContext value="">
      <div ref={copyRef} className="print-copy">
        {pages === 2 ? (
          <>
            <div className="sheet">
              <FirstSheet pick={pick} />
            </div>
            <div className="sheet">
              <SecondSheet pick={pick} />
            </div>
          </>
        ) : (
          <div className="sheet">
            <FirstSheet pick={pick} />
            <SecondSheet pick={pick} />
          </div>
        )}
      </div>
    </FindContext>
  );
}
