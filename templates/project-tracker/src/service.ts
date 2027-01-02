import type { BoardService } from './board';
import { inMemory } from './mocks/memory';

/** The service the pages run on. Put your own here. */
export const service: BoardService = inMemory();
