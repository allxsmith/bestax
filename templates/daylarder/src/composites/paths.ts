import { dayToAddress } from '../data/building';
import { CIRCUIT_DAYS } from '../data/figures';

/** The address of a circuit's page, on `day` where its two weeks have it. */
export const circuitPath = (id: string, day: number) =>
  `/circuits/${id}${day > -CIRCUIT_DAYS ? `?day=${dayToAddress(day)}` : ''}`;
