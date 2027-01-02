import { demoThermostat } from './demoThermostat';
import type { Thermostat } from './types';

/** The thermostat the app talks to. Put your own here. */
export const thermostat: Thermostat = demoThermostat();

export type * from './types';
