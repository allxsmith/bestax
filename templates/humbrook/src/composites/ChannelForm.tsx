import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Icon,
  Input,
  RadioCard,
  Radios,
  Taginput,
  TextArea,
  type TaginputTag,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { useTeam, useTeamView } from '../blocks/scripted-team';
import {
  CHANNEL_ICONS,
  channelIdFor,
  isNameTaken,
  type ChannelIcon,
} from '../data/channels';
import { TEAMMATES } from '../data/script';
import { FormDialog } from './FormDialog';
import { addressOf, useHumbrook } from './humbrook';

const ICONS = Object.keys(CHANNEL_ICONS) as ChannelIcon[];
const NAMES = TEAMMATES.map(({ name }) => name);

/** The id of someone picked in the People field. */
const idOf = (tag: TaginputTag) => (typeof tag === 'string' ? tag : tag.value);

/** Makes a channel, and goes there with the box ready. */
export function ChannelForm({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { me, script, addChannel } = useTeam();
  const { channels } = useTeamView();
  const { picture } = useHumbrook();
  const formId = useId();
  const [typed, setTyped] = useState('');

  const schema = z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Give it a name of 2 characters or more')
      .max(40, 'Keep the name to 40 characters')
      .refine(
        name => !isNameTaken(name, channels),
        'There’s a channel by that name already'
      ),
    about: z.string().trim().max(90, 'Keep it to one line, 90 characters'),
    icon: z.enum(ICONS),
    people: z.array(z.custom<TaginputTag>()),
  });
  const form = useForm({
    schema,
    defaultValues: { name: '', about: '', icon: 'tent', people: [] },
  });

  return (
    <FormDialog
      title="Make a channel"
      about="A place for one piece of work, and whoever is on it."
      focusFirst={() => form.setFocus('name')}
      onClose={onClose}
      submit={
        <FormSubmit color="primary" control={form.control} form={formId}>
          Make the channel
        </FormSubmit>
      }
    >
      <Form
        id={formId}
        form={form}
        aria-label="Make a channel"
        onSubmit={({ name, about, icon, people }) => {
          // A name typed and never picked would be left out without a word.
          if (typed.trim()) {
            form.setError(
              'people',
              {
                message: `Pick “${typed.trim()}” from the list, or clear it`,
              },
              { shouldFocus: true }
            );
            return;
          }
          const members = [me, ...people.map(idOf)];
          const places = new Set(
            script.people
              .filter(({ id }) => members.includes(id))
              .map(({ place }) => place)
          ).size;
          const id = channelIdFor(name, channels);
          addChannel({
            id,
            name,
            icon,
            about:
              about.replace(/\s+/g, ' ') ||
              (members.length === 1
                ? 'Only you, so far.'
                : `${members.length} people in ${places === 1 ? 'one workshop' : `${places} workshops`}.`),
            members,
          });
          onClose();
          void navigate(addressOf(id), { state: { isWriting: true } });
        }}
      >
        <Input
          bind={form.field('name')}
          label="Name"
          iconLeftName="hashtag"
          message="2 to 40 characters."
          autoComplete="off"
          required
        />
        <TextArea
          bind={form.field('about')}
          label="What it’s for"
          placeholder="One line, so people know if it’s for them"
          rows={2}
        />
        <Radios
          bind={form.field('icon')}
          label="Icon"
          fieldClassName="icon-choice"
        >
          {ICONS.map(icon => (
            <RadioCard
              key={icon}
              value={icon}
              color="primary"
              hasIndicator={false}
              aria-label={CHANNEL_ICONS[icon]}
            >
              <Icon name={icon} />
            </RadioCard>
          ))}
        </Radios>
        <Taginput
          bind={form.field('people')}
          label="People"
          placeholder="Add someone"
          data={NAMES}
          allowNew={false}
          hasCounter={false}
          openOnFocus
          keepFirst
          rounded
          className="people-picker"
          onTyping={setTyped}
          onAdd={() => setTyped('')}
          createTag={name => {
            const person = TEAMMATES.find(
              one => one.name.toLowerCase() === name.toLowerCase()
            )!;
            return { value: person.id, label: person.name };
          }}
          tagTemplate={tag => (
            <span className="people-picker-name">
              <span className="people-picker-face" aria-hidden="true">
                {picture(idOf(tag))}
              </span>
              {typeof tag === 'string' ? tag : tag.label}
            </span>
          )}
        />
      </Form>
    </FormDialog>
  );
}
