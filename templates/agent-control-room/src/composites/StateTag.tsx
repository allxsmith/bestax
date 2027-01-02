import { Tag } from '@allxsmith/bestax-bulma';
import type { Agent } from '../agents';
import { clock } from '../write';

const TEXT: Record<Agent['state'], string> = {
  waiting: 'Waiting',
  stuck: 'Stuck',
  working: 'Running',
  done: 'Done today',
  later: 'Later',
  paused: 'Paused',
  stopped: 'Stopped',
  off: 'Not today',
};

export const StateTag = ({ agent }: { agent: Agent }) => (
  <Tag className={`state is-${agent.state}`}>
    {agent.state === 'later'
      ? `Starts ${clock(agent.start)}`
      : TEXT[agent.state]}
  </Tag>
);
