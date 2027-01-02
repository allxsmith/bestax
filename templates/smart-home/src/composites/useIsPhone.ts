import { useMatches } from './useMatches';

/** Whether the window is a phone's, for a chart that shows fewer labels there. */
export const useIsPhone = () => useMatches('(max-width: 768px)');
