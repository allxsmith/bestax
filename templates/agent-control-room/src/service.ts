import type { AgentService } from './agents';
import { scriptedDay } from './mocks/scripted';

/** The service the pages run on. Put your own here. */
export const service: AgentService = scriptedDay();
