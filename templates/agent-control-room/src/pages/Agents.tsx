import { Link } from 'react-router';
import {
  Box,
  Button,
  Icon,
  Progress,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import type { Agent } from '../agents';
import { Plate } from '../composites/art';
import { PageHead } from '../composites/Panel';
import { StateTag } from '../composites/StateTag';
import { useDay } from '../day';
import { useIsDesktop, useTitle } from '../hooks';
import { aloneText, hoursText, money, moneyShort } from '../write';

const Today = ({ agent: { cost, setup } }: { agent: Agent }) => (
  <>
    <strong className="figure">{money(cost)}</strong>{' '}
    <span className="is-quiet figure">of {moneyShort(setup.limit)}</span>
  </>
);

export function Agents() {
  useTitle('Agents');
  const { day } = useDay();
  const isDesktop = useIsDesktop();
  const { agents } = day;
  return (
    <>
      <PageHead
        title="The timetable"
        lead={`${agents.length} agents, when they run and how far they go without you.`}
      >
        <Button as={Link} to="/agents/new" color="primary" size="large">
          <Icon name="plus" />
          <span>Add an agent</span>
        </Button>
      </PageHead>
      {isDesktop ? (
        <Box className="sheet">
          <Table isFullwidth className="board">
            <caption className="is-sr-only">Your agents</caption>
            <Thead>
              <Tr>
                <Th scope="col">Agent</Th>
                <Th scope="col">Runs</Th>
                <Th scope="col">Alone</Th>
                <Th scope="col">Today</Th>
                <Th scope="col" className="is-state">
                  <span className="is-sr-only">Now</span>
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {agents.map(agent => (
                <Tr key={agent.id}>
                  <Th scope="row">
                    <div className="named">
                      <Plate agent={agent} />
                      <span>
                        <Link to={`/agents/${agent.id}`}>
                          {agent.setup.name}
                        </Link>
                        <span className="is-quiet">{agent.setup.job}</span>
                      </span>
                    </div>
                  </Th>
                  <Td>{hoursText(agent.setup)}</Td>
                  <Td>{aloneText(agent)}</Td>
                  <Td className="is-today">
                    <Today agent={agent} />
                    <Progress
                      size="small"
                      color="info"
                      value={agent.cost}
                      max={agent.setup.limit}
                      aria-label={`${agent.setup.name}’s cost of its limit`}
                    />
                  </Td>
                  <Td className="is-state">
                    <StateTag agent={agent} />
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Box>
      ) : (
        <ul className="agent-cards">
          {agents.map(agent => (
            <li key={agent.id}>
              <Box>
                <div className="agent-head">
                  <Plate agent={agent} size={38} />
                  <Link to={`/agents/${agent.id}`}>{agent.setup.name}</Link>
                  <StateTag agent={agent} />
                </div>
                <p className="is-quiet">{agent.setup.job}</p>
                <dl>
                  <dt>Runs</dt>
                  <dd>{hoursText(agent.setup)}</dd>
                  <dt>Alone</dt>
                  <dd>{aloneText(agent)}</dd>
                  <dt>Today</dt>
                  <dd>
                    <Today agent={agent} />
                  </dd>
                </dl>
              </Box>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
