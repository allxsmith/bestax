import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Buttons,
  CheckboxCard,
  Icon,
  IconButton,
  Input,
  Span,
  StatusRegion,
  Switch,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Sign } from '../composites/Sign';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Face } from '../composites/Face';
import { sayIt, useSay } from '../composites/hooks';
import { Mark } from '../composites/Mark';
import { Marked } from '../composites/Marked';
import { forWords } from '../composites/NewsCards';
import { Card, PageTitle } from '../composites/Parts';
import { EVERYONE, TEAMS, firstName, me, personOf } from '../data/people';
import type { Team } from '../data/people';
import { addPost, saveDraft, useStore, type Draft } from '../data/store';

const START: Draft = {
  title: 'Loading bay two is shut on Thursday',
  body: 'The floor is being relaid from 7 until about 3. Bring everything through bay one, and leave ten extra minutes.\n\nWilf is on the radio if a truck turns up early.',
  teams: ['Works', 'Dispatch'],
  asksRead: true,
  toPhones: true,
  takesReplies: false,
};

const schema = z.object({
  title: z.string().trim().min(1, 'Give it a headline'),
  body: z.string().trim().min(1, 'Say what’s going on'),
  asksRead: z.boolean(),
  toPhones: z.boolean(),
  takesReplies: z.boolean(),
});

/** Who the preview is for: someone who'd get it. */
const READER: Record<Team, string> = {
  Works: 'odette-farrow',
  Dispatch: 'wilf-tansley',
  Studio: 'priya-lanyon',
  Sales: 'nadia-ferris',
  Office: 'cyril-banfield',
};

const MARKS = [
  ['bold', 'Bold', '**'],
  ['italic', 'Italic', '_'],
  ['list-ul', 'List', '- '],
] as const;

export function PostNews() {
  const { draft } = useStore();
  const navigate = useNavigate();
  const [said, say] = useSay();
  const { teams: sentTo, ...rest } = draft ?? START;
  const form = useForm({
    schema,
    defaultValues: rest,
  });
  // Nobody picked means everybody.
  const [teams, setTeams] = useState<Team[]>(sentTo);
  const [isNobody, setIsNobody] = useState(false);
  const isEveryone = teams.length === 0;
  const now = useWatch({ control: form.control });
  const count = isEveryone
    ? EVERYONE
    : TEAMS.filter(({ name }) => teams.includes(name)).reduce(
        (sum, team) => sum + team.count,
        0
      );
  const readerTeam = teams.includes('Dispatch')
    ? 'Dispatch'
    : (teams[0] ?? 'Works');
  const reader = personOf(READER[readerTeam])!;

  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const selectRef = useRef<[number, number] | null>(null);
  useEffect(() => {
    const box = bodyRef.current;
    if (!box || !selectRef.current) return;
    box.focus();
    box.setSelectionRange(...selectRef.current);
    selectRef.current = null;
  }, [now.body]);

  /** Puts a mark round what's selected, or at the start of its lines. */
  const mark = (sign: string) => {
    const box = bodyRef.current;
    if (!box) return;
    const { value, selectionStart: from, selectionEnd: to } = box;
    let next: string;
    if (sign === '- ') {
      const start = value.lastIndexOf('\n', from - 1) + 1;
      const lines = value.slice(start, to).split('\n');
      const isOn = lines.every(line => line.startsWith(sign));
      const listed = lines
        .map(line => (isOn ? line.slice(2) : `${sign}${line}`))
        .join('\n');
      next = value.slice(0, start) + listed + value.slice(to);
      selectRef.current = [start, start + listed.length];
    } else {
      // A mark hugs its words, so spaces at the ends stay outside it.
      const picked = value.slice(from, to);
      const words = picked.trim() || 'words';
      const lead = picked.trim() ? picked.indexOf(words) : 0;
      const tail = picked.trim() ? picked.slice(lead + words.length) : '';
      next = `${value.slice(0, from + lead)}${sign}${words}${sign}${tail}${value.slice(to)}`;
      const start = from + lead + sign.length;
      selectRef.current = [start, start + words.length];
    }
    form.setValue('body', next, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <Form
      form={form}
      onSubmit={({ title, body: text, asksRead, takesReplies }) => {
        const id = addPost({
          title,
          dek: '',
          body: text,
          teams,
          asksRead,
          replies: takesReplies ? [] : undefined,
        });
        void navigate(`/news/${id}`);
      }}
    >
      <PageTitle
        title="Post news"
        aside={
          <Buttons mb="0">
            <Button
              type="button"
              onClick={() => {
                saveDraft({ ...form.getValues(), teams });
                say('Your draft is saved. It’s on the news page');
              }}
            >
              Save draft
            </Button>
            <FormSubmit color="primary">
              <Icon name="bullhorn" />
              <Span>Post to {count} people</Span>
            </FormSubmit>
          </Buttons>
        }
      />
      <StatusRegion items={said} describe={sayIt} />
      {said[0] && (
        <p className="note is-good" aria-hidden="true">
          {said[0].text}.
        </p>
      )}
      <div className="with-side is-post">
        <Card className="is-roomy pile">
          <Input bind={form.field('title')} label="Headline" required />
          <div className="editor">
            <div className="marks" role="group" aria-label="Marks">
              {MARKS.map(([icon, name, sign]) => (
                <IconButton
                  key={name}
                  type="button"
                  size="small"
                  icon={<Sign name={icon} />}
                  aria-label={name}
                  title={name}
                  onClick={() => mark(sign)}
                />
              ))}
            </div>
            <TextArea
              ref={bodyRef}
              bind={form.field('body')}
              label="What’s the news?"
              rows={6}
              required
            />
          </div>
          <fieldset className="choices">
            <legend className="hd is-card">Who sees it</legend>
            <div className="choice-grid is-teams">
              <CheckboxCard
                checked={isEveryone}
                onChange={() => {
                  if (isEveryone) setIsNobody(true);
                  setTeams([]);
                }}
                title={<TeamLine name="Everyone" count={EVERYONE} />}
              />
              {TEAMS.map(({ name, count: size }) => (
                <CheckboxCard
                  key={name}
                  checked={teams.includes(name)}
                  onChange={() => {
                    setIsNobody(false);
                    setTeams(
                      teams.includes(name)
                        ? teams.filter(each => each !== name)
                        : TEAMS.map(team => team.name).filter(
                            each => each === name || teams.includes(each)
                          )
                    );
                  }}
                  title={<TeamLine name={name} count={size} />}
                />
              ))}
            </div>
            {isNobody && isEveryone && (
              <p className="is-quiet is-small" role="status">
                Pick a team to send it to fewer people.
              </p>
            )}
          </fieldset>
          <div className="switches">
            {(
              [
                [
                  'asksRead',
                  'Ask people to say they’ve read it',
                  'You’ll see who hasn’t',
                ],
                [
                  'toPhones',
                  'Send it to phones as well',
                  'Most of Works has no desk',
                ],
                ['takesReplies', 'Let people reply', ''],
              ] as const
            ).map(([name, label, about]) => (
              <div key={name}>
                <span>
                  <b id={`post-${name}`}>{label}</b>
                  {about && <span className="is-quiet is-small">{about}</span>}
                </span>
                <Switch
                  bind={form.field(name)}
                  color="primary"
                  aria-labelledby={`post-${name}`}
                />
              </div>
            ))}
          </div>
        </Card>
        <section aria-labelledby="post-preview" className="preview">
          <Title as="h2" id="post-preview" className="preview-title">
            <Icon name="eye" variant="regular" />
            <span>
              How it looks to {firstName(reader)}, in {readerTeam}
            </span>
          </Title>
          <div className="phone">
            <div className="phone-card">
              <div className="phone-top">
                <Mark />
                <span className="is-quiet is-small">
                  {forWords({ teams })}. Now
                </span>
              </div>
              <p className="hd is-phone">{now.title || 'Your headline'}</p>
              <Marked text={now.body || 'What’s going on.'} />
              <div className="who">
                <Face person={me} size={32} />
                <span>{me.name}</span>
              </div>
              {now.asksRead && (
                <span className="phone-button">
                  <Icon name="check" size="small" />
                  I’ve read it
                </span>
              )}
              {now.takesReplies && (
                <span className="phone-button is-plain">Reply</span>
              )}
            </div>
          </div>
        </section>
      </div>
    </Form>
  );
}

const TeamLine = ({ name, count }: { name: string; count: number }) => (
  <span className="team-line">
    {name} <span>{count}</span>
  </span>
);
