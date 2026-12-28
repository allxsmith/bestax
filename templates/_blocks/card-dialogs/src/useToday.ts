import { useEffect, useState } from 'react';
import { isoDay } from './days';

/** The visitor's today, as a date to keep. A page left open turns with it. */
export function useToday(): string {
  const [today, setToday] = useState(() => isoDay(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(isoDay(new Date())), 10_000);
    return () => clearInterval(timer);
  }, []);
  return today;
}
