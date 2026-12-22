import { useColorMode } from '../blocks/color-scheme';
import { RainGarden } from '../scenes/rain-garden';

/** The rain over the sprout, by day on a light page and at dusk on a dark one. */
export function RainArt({ className }: { className?: string }) {
  const { scheme } = useColorMode();
  return (
    <div className={className ? `rain-art ${className}` : 'rain-art'}>
      <RainGarden fit="cover" palette={scheme === 'dark' ? 'dusk' : 'day'} />
    </div>
  );
}
