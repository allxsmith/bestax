import { useState, type FormEvent } from 'react';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Dialog,
  Flex,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Select,
  Span,
  Strong,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import { errorMessage } from '../blocks/auth-kit';
import {
  PEOPLE,
  type Condition,
  type PersonId,
  type Rule,
  type Test,
  type Where,
} from '../data/seed';
import { fits, sayThen, sayWhen } from '../rules';
import { AwayTag, howMany } from '../composites/Bits';
import { useNarrow } from '../composites/media';
import { useApp } from '../composites/useApp';
import { useAway } from '../composites/useAway';
import { useMail } from '../composites/useMail';
import { MoveMenu, SettingsPage } from './Settings';

const blank = (): Condition => ({
  id: crypto.randomUUID(),
  where: 'subject',
  test: 'has',
  text: '',
});

function RuleForm({ rule, onDone }: { rule: Rule; onDone: () => void }) {
  const { conversations, labels, rules, personName } = useMail();
  const { send } = useApp();
  const { awayOf } = useAway();
  const [now, setNow] = useState(rule);
  const [problem, setProblem] = useState<{ id: string; words: string }>();
  const on = rules.find(one => one.id === rule.id)?.on;
  const isNew = on === undefined;
  const change = (part: Partial<Rule>) => {
    setNow(was => ({ ...was, ...part }));
    setProblem(undefined);
  };
  const changeOne = (id: string, part: Partial<Condition>) =>
    change({
      any: now.any.map(one => (one.id === id ? { ...one, ...part } : one)),
    });
  const caught = conversations.filter(one => fits(now, one)).length;
  const at = (id: string) => `${rule.id}-${id}`;
  const refuse = (id: string, words: string) => {
    setProblem({ id, words });
    document.getElementById(at(id))?.focus();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!now.name.trim()) return refuse('name', 'Give it a name.');
    const empty = now.any.find(one => !one.text.trim());
    if (empty) return refuse(empty.id, 'Say what to look for.');
    if (!now.label && !now.who && !now.done)
      return refuse('label', 'Pick at least one thing for it to do.');
    let refused = '';
    const went = await send(
      () =>
        // Its switch is outside the form, and may have been pressed since.
        mailApi.save('rules', { ...now, on: on ?? now.on }).catch(error => {
          refused = errorMessage(error);
        }),
      () => (refused ? '' : isNew ? 'Rule added' : 'Rule saved')
    );
    if (refused) return refuse('name', refused);
    if (went) onDone();
  };
  const wrong = (id: string) =>
    problem?.id === id
      ? ({
          color: 'danger',
          message: problem.words,
          messageColor: 'danger',
          'aria-invalid': true,
        } as const)
      : {};
  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={now.name || 'New rule'}
      className="rule-form"
    >
      <Input
        id={at('name')}
        label="Name"
        value={now.name}
        {...wrong('name')}
        onChange={event => change({ name: event.target.value })}
      />
      <Title as="h3" textSize="6" mt="4" mb="2">
        When any of these is true
      </Title>
      {now.any.map((one, k) => (
        <Columns key={one.id} isMobile isMultiline className="condition">
          <Column sizeMobile="half" sizeTablet="one-quarter" py="0">
            <Select
              aria-label={`Condition ${k + 1}, look in`}
              isFullwidth
              value={one.where}
              onChange={event =>
                changeOne(one.id, { where: event.target.value as Where })
              }
            >
              <option value="from">From</option>
              <option value="subject">Subject</option>
              <option value="message">Message</option>
            </Select>
          </Column>
          <Column sizeMobile="half" sizeTablet="one-quarter" py="0">
            <Select
              aria-label={`Condition ${k + 1}, how`}
              isFullwidth
              value={one.test}
              onChange={event =>
                changeOne(one.id, { test: event.target.value as Test })
              }
            >
              <option value="has">has</option>
              <option value="ends">ends in</option>
            </Select>
          </Column>
          <Column sizeMobile="full" sizeTablet="half" py="0">
            <Flex gap="1">
              <Block mb="0" flexGrow="1" className="shrinks">
                <Input
                  id={at(one.id)}
                  aria-label={`Condition ${k + 1}, words`}
                  value={one.text}
                  {...wrong(one.id)}
                  onChange={event =>
                    changeOne(one.id, { text: event.target.value })
                  }
                />
              </Block>
              <IconButton
                icon="xmark"
                color="text"
                aria-label={`Remove condition ${k + 1}`}
                isDisabled={now.any.length === 1}
                onClick={() =>
                  change({ any: now.any.filter(c => c.id !== one.id) })
                }
              />
            </Flex>
          </Column>
        </Columns>
      ))}
      <Button
        type="button"
        color="ghost"
        size="small"
        onClick={() => change({ any: [...now.any, blank()] })}
      >
        <Icon name="plus" />
        <Span>Add a condition</Span>
      </Button>
      <Title as="h3" textSize="6" mt="4" mb="2">
        Then
      </Title>
      <Columns className="condition">
        <Column py="0">
          <Select
            id={at('label')}
            label="Add a label"
            isFullwidth
            value={now.label ?? ''}
            {...wrong('label')}
            onChange={event =>
              change({ label: event.target.value || undefined })
            }
          >
            <option value="">No label</option>
            {labels.map(label => (
              <option key={label.id} value={label.id}>
                {label.name}
              </option>
            ))}
          </Select>
        </Column>
        <Column py="0">
          <Select
            label="Assign to"
            isFullwidth
            value={now.who ?? ''}
            onChange={event =>
              change({ who: (event.target.value || undefined) as PersonId })
            }
          >
            <option value="">Nobody</option>
            {PEOPLE.map(who => (
              <option key={who} value={who}>
                {personName(who)}
                {awayOf(who)?.isNow && ` · ${awayOf(who)?.words}`}
              </option>
            ))}
          </Select>
        </Column>
      </Columns>
      <Switch
        color="primary"
        checked={now.done ?? false}
        onChange={event => change({ done: event.target.checked })}
        mt="2"
      >
        Mark it done
      </Switch>
      <Flex alignItems="center" flexWrap="wrap" gap="2" mt="4">
        <Buttons mb="0">
          <Button type="submit" color="primary">
            Save rule
          </Button>
          <Button onClick={onDone}>Cancel</Button>
        </Buttons>
        <Paragraph textSize="7" role="status">
          It fits {howMany(caught)} you have now.
        </Paragraph>
      </Flex>
    </form>
  );
}

export function RuleSettings() {
  const { rules, labels, me } = useMail();
  const isNarrow = useNarrow();
  const { send } = useApp();
  const { awayOf } = useAway();
  const [open, setOpen] = useState('');
  const [fresh, setFresh] = useState<Rule | null>(null);
  const [dropping, setDropping] = useState<Rule | null>(null);
  const close = (id: string) => {
    setOpen('');
    requestAnimationFrame(() =>
      document.getElementById(`toggle-${id}`)?.focus()
    );
  };
  return (
    <SettingsPage
      page="rules"
      intro="Rules sort new mail as it arrives, from the top down."
      action={
        <Button
          color="primary"
          id="toggle-new"
          onClick={() => {
            setOpen('');
            setFresh({
              id: crypto.randomUUID(),
              name: '',
              on: true,
              any: [blank()],
            });
          }}
        >
          <Icon name="plus" />
          <Span>New rule</Span>
        </Button>
      }
    >
      {fresh && (
        <Box mb="4">
          <RuleForm
            rule={fresh}
            onDone={() => {
              setFresh(null);
              document.getElementById('toggle-new')?.focus();
            }}
          />
        </Box>
      )}
      <Box p="0" mb="3">
        <ul role="list">
          {rules.map(rule => (
            <li key={rule.id} className="ruled">
              <Flex alignItems="center" flexWrap="wrap" gap="1" px="3" py="3">
                <MoveMenu list="rules" id={rule.id} name={rule.name} />
                <Block mb="0" flexGrow="1" className="shrinks rule-words">
                  <Strong display="block">{rule.name}</Strong>
                  <Span display="block" className="mail-line">
                    <Span className="quiet">When</Span> {sayWhen(rule)}
                  </Span>
                  <Span display="block" className="mail-line">
                    <Span className="quiet">Then</Span>{' '}
                    {sayThen(rule, labels, me)}
                  </Span>
                  {rule.on && rule.who && awayOf(rule.who)?.isNow && (
                    <Span display="block" className="mail-line">
                      <AwayTag>{awayOf(rule.who)!.words}</AwayTag>{' '}
                      <Span className="quiet">
                        Its mail is left for the team
                      </Span>
                    </Span>
                  )}
                </Block>
                <Flex alignItems="center" gap="1" ml="auto">
                  <Switch
                    color="primary"
                    isRounded
                    checked={rule.on}
                    aria-label={rule.name}
                    onChange={() =>
                      send(
                        () => mailApi.save('rules', { ...rule, on: !rule.on }),
                        `${rule.name} is ${rule.on ? 'off' : 'on'}`
                      )
                    }
                  />
                  <IconButton
                    id={`toggle-${rule.id}`}
                    icon={open === rule.id ? 'chevron-up' : 'chevron-down'}
                    color="text"
                    size="small"
                    aria-label={`Edit ${rule.name}`}
                    aria-expanded={open === rule.id}
                    onClick={() => {
                      setFresh(null);
                      setOpen(open === rule.id ? '' : rule.id);
                    }}
                  />
                  <IconButton
                    icon="trash"
                    color="text"
                    size="small"
                    aria-label={`Delete ${rule.name}`}
                    onClick={() => setDropping(rule)}
                  />
                </Flex>
              </Flex>
              {open === rule.id && (
                <Box
                  hasShadow={false}
                  bgColor="scheme-main-bis"
                  mx={isNarrow ? '2' : '3'}
                  mb="3"
                  p={isNarrow ? '3' : '4'}
                >
                  <RuleForm rule={rule} onDone={() => close(rule.id)} />
                </Box>
              )}
            </li>
          ))}
        </ul>
        {!rules.length && <Paragraph p="4">No rules yet.</Paragraph>}
      </Box>
      <Paragraph textSize="7">
        To see them at work, press the round arrow over the inbox’s list, which
        brings in a new email.
      </Paragraph>
      <Dialog
        type="danger"
        isOpen={dropping !== null}
        title={`Delete ${dropping?.name ?? ''}?`}
        message="New mail stops being sorted by it. What it has done stays."
        confirmText="Delete it"
        cancelText="Keep it"
        onCancel={() => setDropping(null)}
        onConfirm={() => {
          const { id, name } = dropping!;
          setDropping(null);
          void send(() => mailApi.drop('rules', id), `${name} deleted`);
        }}
      />
    </SettingsPage>
  );
}
