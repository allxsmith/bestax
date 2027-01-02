import { moodReason, type Mood } from '../data/moods';
import { useRoutines } from '../data/routines';
import { useHome } from './context';

/** Sets a mood, and says so with an Undo. */
export function useMood() {
  const { home, run } = useHome();
  const { routines } = useRoutines();
  return (mood: Mood) =>
    void run(mood.changes(home, routines), moodReason(mood));
}
