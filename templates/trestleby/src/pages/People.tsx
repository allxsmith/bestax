import { useState } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import { Button, Icon, Input, Select, Title } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  addDays,
  askingFor,
  awayText,
  monthDay,
  office as desk,
  openJobs,
  peopleTitle,
  several,
  TEAM_IDS,
  TEAMS,
  TODAY,
  useOffice,
  type Says,
  type TeamId,
} from '../bakehouse';
import { ChairIcon } from '../composites/Chair';
import { Face } from '../composites/Face';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { RoomDialog } from '../composites/Write';

function AddForm({ onClose }: { onClose: () => void }) {
  const form = useForm({
    schema: z.object({
      name: z
        .string()
        .trim()
        .min(1, 'Who is it?')
        .max(40, 'Keep it to 40 letters'),
      says: z.enum(['she', 'he', 'they']),
      team: z.enum(TEAM_IDS),
      job: z
        .string()
        .trim()
        .min(1, 'Say what they’ll do')
        .max(30, 'Keep it to 30 letters'),
      joined: z
        .string()
        .regex(/^\d{4}-\d\d-\d\d$/, 'Pick their first day')
        .refine(day => day > TODAY, 'Pick a day after today'),
    }),
    defaultValues: {
      name: '',
      says: 'they' as Says,
      team: 'shop' as TeamId,
      job: '',
      joined: addDays(TODAY, 12),
    },
  });
  return (
    <Form
      form={form}
      onSubmit={given => {
        desk.hire(given);
        say(
          `${given.name} has a chair, and starts on ${monthDay(given.joined)}.`
        );
        onClose();
      }}
    >
      <Input label="Name" autoComplete="off" bind={form.field('name')} />
      <div className="field-pair">
        <Select label="Spoken of as" bind={form.field('says')}>
          <option value="she">She</option>
          <option value="he">He</option>
          <option value="they">They</option>
        </Select>
        <Select label="Where they’ll sit" bind={form.field('team')}>
          {TEAM_IDS.map(id => (
            <option key={id} value={id}>
              {TEAMS[id].name}
            </option>
          ))}
        </Select>
      </div>
      <Input label="Job" autoComplete="off" bind={form.field('job')} />
      <Input
        label="First day"
        type="date"
        min={addDays(TODAY, 1)}
        bind={form.field('joined')}
      />
      <FormSubmit color="primary" isFullwidth>
        Pull up a chair
      </FormSubmit>
    </Form>
  );
}

export function People() {
  const office = useOffice();
  const [isAdding, setIsAdding] = useState(false);
  const close = () => setIsAdding(false);
  return (
    <>
      <PageHead
        title={peopleTitle(office)}
        text="Everyone at the table, by where they sit."
      >
        <Button color="primary" onClick={() => setIsAdding(true)}>
          <Icon name="plus" />
          <span>Add someone</span>
        </Button>
      </PageHead>
      <div className="site-row page">
        {TEAM_IDS.map(team => {
          const here = office.people.filter(each => each.team === team);
          return (
            <section key={team} className="team">
              <Title as="h2">
                {TEAMS[team].name} <span>{here.length}</span>
              </Title>
              <ul>
                {here.map(each => {
                  const away = awayText(each);
                  return (
                    <li key={each.id}>
                      <Link to={`/people/${each.id}`} className="person-card">
                        <Face name={each.name} look={away ? 'soft' : 'in'} />
                        <span>
                          <strong>{each.name}</strong>
                          <span className="is-quiet">
                            {each.job}
                            {away ? '' : `, since ${each.joined.slice(0, 4)}`}
                          </span>
                          {away && <span className="away-text">{away}</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
                {openJobs(office)
                  .filter(job => job.team === team)
                  .map(job => (
                    <li key={job.id}>
                      <Link
                        to={`/hiring/${job.id}`}
                        className="person-card is-empty"
                      >
                        <ChairIcon />
                        <span>
                          <strong>{job.title}</strong>
                          <span className="is-quiet">
                            Empty,{' '}
                            {several(
                              askingFor(office, job.id).length,
                              'person',
                              'people'
                            )}{' '}
                            asking
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          );
        })}
      </div>
      <RoomDialog title="Add someone" isOpen={isAdding} onClose={close}>
        <AddForm onClose={close} />
      </RoomDialog>
    </>
  );
}
