import type { ComponentType } from 'react';
import type { ToolKey } from '../types';
import { LightScreen } from './Light';
import { MonthScreen } from './Month';
import { PlantScreen } from './Plant';
import { TodayScreen } from './Today';

/** The screen that shows each of the app's tools. */
export const SCREENS: Record<ToolKey, ComponentType> = {
  reminders: TodayScreen,
  log: PlantScreen,
  light: LightScreen,
  calendar: MonthScreen,
};
