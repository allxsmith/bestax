import {
  Box,
  Button,
  EmptyState,
  Icon,
  SegmentedControl,
  Select,
  Table,
  Tag,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import type { LogEntry } from '../agents';
import { saveFile } from '../blocks/file-save';
import { PageHead } from '../composites/Panel';
import { useDay } from '../day';
import { useIsDesktop, usePicked, useTitle } from '../hooks';
import { clockAm, csv } from '../write';

const WORD: Record<LogEntry['kind'], string> = {
  asked: 'Asked',
  stuck: 'Stuck',
  yes: 'Yes',
  no: 'No',
  alone: 'Alone',
  rule: 'Rule',
};

const SHOWN = {
  all: { text: 'Everything', kinds: Object.keys(WORD) },
  you: { text: 'You decided', kinds: ['yes', 'no', 'rule'] },
  alone: { text: 'Done alone', kinds: ['alone'] },
};
type Shown = keyof typeof SHOWN;

const isShown = (value: string | null): value is Shown =>
  value !== null && Object.hasOwn(SHOWN, value);

const Say = ({ kind }: { kind: LogEntry['kind'] }) => (
  <Tag className={`say is-${kind}`}>{WORD[kind]}</Tag>
);

export function Log() {
  useTitle('Log');
  const { day } = useDay();
  const isDesktop = useIsDesktop();
  const [params, pick] = usePicked();
  const typed = params.get('show');
  const shown = isShown(typed) ? typed : 'all';
  const who = day.agents.some(({ id }) => id === params.get('agent'))
    ? params.get('agent')!
    : 'any';
  const nameOf = (id: string | null) =>
    day.agents.find(agent => agent.id === id)?.setup.name ?? 'Every agent';
  const rows = day.log.filter(
    ({ kind, agentId }) =>
      SHOWN[shown].kinds.includes(kind) && (who === 'any' || agentId === who)
  );
  return (
    <>
      <PageHead
        title="Who allowed what"
        lead="Everything an agent did today, and whose say-so it had. Nothing here can be changed or removed."
      />
      <div className="controls">
        <SegmentedControl
          aria-label="Show"
          color="primary"
          value={shown}
          onChange={value => pick({ show: value === 'all' ? null : value })}
        >
          {Object.entries(SHOWN).map(([value, { text }]) => (
            <SegmentedControl.Segment key={value} value={value}>
              {text}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
        <Select
          aria-label="Agent"
          value={who}
          onChange={event =>
            pick({
              agent: event.target.value === 'any' ? null : event.target.value,
            })
          }
        >
          <option value="any">Any agent</option>
          {day.agents.map(({ id, setup }) => (
            <option key={id} value={id}>
              {setup.name}
            </option>
          ))}
        </Select>
        <Button
          className="controls-end"
          isDisabled={!rows.length}
          onClick={() =>
            saveFile(
              `log-${day.date}.csv`,
              csv([
                ['Time', 'Agent', 'What happened', 'Said', 'Whose say-so'],
                ...rows.map(({ at, agentId, what, kind, by }) => [
                  clockAm(at),
                  nameOf(agentId),
                  what,
                  WORD[kind],
                  by,
                ]),
              ]),
              'text/csv'
            )
          }
        >
          <Icon name="download" />
          <span>Save as CSV</span>
        </Button>
      </div>
      {rows.length === 0 ? (
        <Box>
          <EmptyState>
            <EmptyState.Title>Nothing like that today</EmptyState.Title>
            <EmptyState.Description>
              {nameOf(who)} has nothing under “{SHOWN[shown].text}”.
            </EmptyState.Description>
            <EmptyState.Actions>
              <Button
                color="primary"
                onClick={() => {
                  pick({ show: null, agent: null });
                }}
              >
                Show everything
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </Box>
      ) : isDesktop ? (
        <Box className="sheet">
          <Table isFullwidth className="board is-log">
            <caption className="is-sr-only">What happened today</caption>
            <Thead>
              <Tr>
                <Th scope="col">Time</Th>
                <Th scope="col">Agent</Th>
                <Th scope="col">What happened</Th>
                <Th scope="col">Whose say-so</Th>
              </Tr>
            </Thead>
            <Tbody>
              {rows.map(({ id, at, agentId, what, by, kind }) => (
                <Tr key={id}>
                  <Td className="figure">
                    <strong>{clockAm(at)}</strong>
                  </Td>
                  <Td>
                    <strong>{nameOf(agentId)}</strong>
                  </Td>
                  <Td>{what}</Td>
                  <Td>
                    <span className="say-so">
                      <Say kind={kind} />
                      <span className="is-quiet">{by}</span>
                    </span>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Box>
      ) : (
        <Box className="sheet">
          <ul className="log-list">
            {rows.map(({ id, at, agentId, what, by, kind }) => (
              <li key={id}>
                <p className="log-head">
                  <span className="is-quiet figure is-small">
                    {clockAm(at)}
                  </span>
                  <strong>{nameOf(agentId)}</strong>
                  <Say kind={kind} />
                </p>
                <p>{what}</p>
                <p className="is-quiet is-small">{by}</p>
              </li>
            ))}
          </ul>
        </Box>
      )}
    </>
  );
}
