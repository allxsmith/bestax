import { inMemory } from './mocks/memory';
import type { OfficeService } from './office';

/** The service the pages run on. Put your own here. */
export const service: OfficeService = inMemory();
