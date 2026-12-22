// What there is to do, each with a box to check, what it's about, and when
// it's due. A checked task stays in its place, so a slip can be unchecked.
import {
  Avatar,
  Block,
  Checkbox,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Link } from 'react-router';
import { crmApi } from '../api';
import { TODAY, type Task } from '../data/seed';
import { dueDay } from '../dates';
import { KIND, Owner } from './Tags';
import { useCrm } from './useCrm';
import { useSend } from './useSend';

function Row({
  task,
  withOwner,
  about,
}: {
  task: Task;
  withOwner?: boolean;
  about?: boolean;
}) {
  const { companyName, deals } = useCrm();
  const [send, problem] = useSend();
  const late = !task.done && task.due < TODAY;
  const deal = deals.find(d => d.id === task.deal);
  const when =
    task.time && (task.due === TODAY || !about)
      ? `${task.due === TODAY ? '' : `${dueDay(task.due)}, `}${task.time}`
      : dueDay(task.due);
  return (
    <li className="ruled-row">
      <Flex alignItems="center" gap="3" px="5" py="3">
        <Checkbox
          checked={Boolean(task.done)}
          aria-label={task.title}
          onChange={event => {
            const done = event.target.checked;
            void send(() => crmApi.checkTask(task.id, done));
          }}
        />
        <Block mb="0" displayMobile="none">
          <Avatar
            icon={<Icon name={KIND[task.kind].icon} size="small" />}
            color={KIND[task.kind].color}
            size={30}
            aria-hidden
          />
        </Block>
        <Block mb="0" flexGrow="1" className="shrinks">
          {task.done ? (
            <Paragraph className="is-done">{task.title}</Paragraph>
          ) : (
            <Strong>{task.title}</Strong>
          )}
          {about && (
            <Paragraph textSize="7">
              {companyName(task.company)}
              {deal && (
                <>
                  {' · '}
                  <Link to={`/app/pipeline/${deal.id}`}>{deal.name}</Link>
                </>
              )}
            </Paragraph>
          )}
        </Block>
        <Span
          textSize="7"
          textAlign="right"
          flexShrink="0"
          textWeight={late ? 'semibold' : undefined}
          textColor={late ? 'danger' : undefined}
          colorShade={late ? 'bold' : undefined}
        >
          {late && <Span visibility="sr-only">Overdue, </Span>}
          {when}
        </Span>
        {withOwner && <Owner id={task.owner} />}
        {problem}
      </Flex>
    </li>
  );
}

export function TaskList({
  tasks,
  label,
  withOwner,
  about = true,
}: {
  tasks: Task[];
  label: string;
  withOwner?: boolean;
  /** Whether each says its company and deal, which a deal's page needn't. */
  about?: boolean;
}) {
  return (
    <ul role="list" aria-label={label}>
      {tasks.map(task => (
        <Row key={task.id} task={task} withOwner={withOwner} about={about} />
      ))}
    </ul>
  );
}

/** A heading over one group of tasks, with how many it holds. */
export function TaskGroupHeading({
  title,
  count,
  late,
}: {
  title: string;
  count: number;
  late?: boolean;
}) {
  return (
    <Flex
      alignItems="center"
      gap="2"
      px="5"
      py="2"
      backgroundColor="background"
      mb="0"
    >
      <Title
        as="h3"
        textSize="7"
        mb="0"
        textColor={late ? 'danger' : undefined}
        colorShade={late ? 'bold' : undefined}
      >
        {title}
      </Title>
      <Span textSize="7">{count}</Span>
    </Flex>
  );
}
