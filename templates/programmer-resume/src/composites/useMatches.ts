import { useEffect, useState } from 'react';

/**
 * Counts the marks `Hit` left on the paper, and brings the one the reader has
 * got to into view. `page` is whatever decides what's on the paper.
 */
export function useMatches(word: string, page: string) {
  const look = `${page} ${word}`;
  const [found, setFound] = useState({ look: '', total: 0 });
  const [step, setStep] = useState({ look: '', count: 0 });
  const total = found.look === look ? found.total : 0;
  const count = step.look === look ? step.count : 0;
  const at = total ? ((count % total) + total) % total : 0;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const marks = document.querySelectorAll('#paper mark');
      setFound({ look, total: marks.length });
      marks.forEach((mark, index) =>
        mark.classList.toggle('is-here', index === at)
      );
      const here = marks[at]?.getBoundingClientRect();
      if (here && (here.top < 0 || here.bottom > window.innerHeight - 72))
        marks[at]!.scrollIntoView({ block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [look, at]);
  return {
    total,
    at,
    step: (by: 1 | -1) => setStep({ look, count: count + by }),
  };
}
