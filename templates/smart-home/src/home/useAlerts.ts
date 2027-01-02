import { alertsOf } from '../data/alerts';
import { useDevices, useSettings } from '../data/settings';
import { useHome } from './context';

export function useAlerts() {
  const { home, today } = useHome();
  const { settings } = useSettings();
  return alertsOf({ ...home, devices: useDevices() }, today, settings);
}
