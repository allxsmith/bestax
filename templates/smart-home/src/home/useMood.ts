import { moodReason, type Mood } from '../data/moods';
import { useSettings } from '../data/settings';
import { useHome } from './context';

/** Sets a mood, and says so with an Undo. */
export function useMood() {
  const { home, run } = useHome();
  const { settings } = useSettings();
  return (mood: Mood) =>
    void run(mood.changes(home, settings.isIndoorCovered), moodReason(mood));
}
