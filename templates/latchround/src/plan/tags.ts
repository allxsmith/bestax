/** What a label on the plan says, and whether the scan went back to it. */
interface Tag {
  text: string;
  isSeen: boolean;
}

interface Row {
  from: number;
  to: number;
  gap: number;
  /** The narrowest a label is. */
  least: number;
  /** How wide a letter of one is, more or less. */
  letter: number;
}

/** Stands labels side by side, and counts the ones there's no room for, as `+3`. */
export function inARow(tags: Tag[], { from, to, gap, least, letter }: Row) {
  const place = (shown: Tag[]) => {
    let left = from;
    return shown.map(tag => {
      const width = Math.max(least, (tag.text.length + 1.2) * letter);
      const placed = { ...tag, left, width };
      left += width + gap;
      return placed;
    });
  };
  for (let count = tags.length; count > 0; count -= 1) {
    const rest = tags.slice(count);
    const placed = place([
      ...tags.slice(0, count),
      ...(rest.length
        ? [
            {
              text: `+${rest.length}`,
              isSeen: rest.every(({ isSeen }) => isSeen),
            },
          ]
        : []),
    ]);
    const last = placed.at(-1)!;
    if (last.left + last.width <= to) return placed;
  }
  return tags.length
    ? place([
        {
          text: `+${tags.length}`,
          isSeen: tags.every(({ isSeen }) => isSeen),
        },
      ])
    : [];
}
