/**
 * Counts of the parser's work, which the tests compare between a text and
 * one four times as long to hold the work to the text's length. Counting is
 * cheaper and steadier than timing on a busy machine.
 */
export const parseCounter = {
  /** Lines the block parser reads. */
  lines: 0,
  /** Table cells built, the empty ones a short row is filled out with included. */
  cells: 0,
  /** Characters the bare-URL autolinker reads to find where an address ends. */
  scanned: 0,
};
