import { useEffect, useState } from 'react';
import { dateBack } from '../data/days';

/** The visitor's today, as a date to keep. A page left open turns with it. */
export function useToday(): string {
  const [today, setToday] = useState(() => dateBack(0));
  useEffect(() => {
    const timer = setInterval(() => setToday(dateBack(0)), 10_000);
    return () => clearInterval(timer);
  }, []);
  return today;
}
