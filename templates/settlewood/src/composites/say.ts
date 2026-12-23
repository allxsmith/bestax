import { useRef, useState } from 'react';

/** A line for a StatusRegion. Its id is new each time, so the same words are read again. */
export interface Said {
  id: string;
  text: string;
}

export const sayIt = (line: Said) => line.text;

/** What a StatusRegion says last, and the function that says it. */
export function useSay(): [Said[], (text: string) => void] {
  const [said, setSaid] = useState<Said[]>([]);
  const countRef = useRef(0);
  const say = (text: string) => {
    countRef.current += 1;
    setSaid([{ id: String(countRef.current), text }]);
  };
  return [said, say];
}
