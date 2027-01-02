import { useCallback } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Dialog,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, useForm } from '@allxsmith/bestax-forms';
import { useTeam, useTeamView } from '../blocks/scripted-team';
import { directId, directWith } from '../data/direct';
import { ME, TEAMMATES } from '../data/script';
import { addressOf, useHumbrook } from './humbrook';

const REASON_MAX = 60;
const LENGTHS = ['3', '5', '10'];

const schema = z.object({
  to: z.string().min(1, 'Pick whose door to knock on'),
  reason: z
    .string()
    .trim()
    .min(1, 'Say what it’s about, so they can choose how to answer')
    .max(REASON_MAX, `Keep it to ${REASON_MAX} characters`),
  minutes: z.string(),
  readers: z.enum(['pair', 'channel']),
  channel: z.string(),
});

/** A call, asked for with a reason and a length. */
export function KnockForm({
  to,
  onClose,
}: {
  to?: string;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const team = useTeam();
  const { people, channels: every } = useTeamView();
  const { person } = useHumbrook();
  const first = to ?? TEAMMATES[0].id;
  const common = (id: string) =>
    every.filter(
      ({ id: channel, members }) =>
        !directWith(channel) && members.includes(ME) && members.includes(id)
    );
  const form = useForm({
    schema,
    defaultValues: {
      to: first,
      reason: '',
      minutes: LENGTHS[0],
      readers: 'pair' as const,
      channel: common(first)[0]?.id ?? '',
    },
  });
  const [who, readers, channel] = useWatch({
    control: form.control,
    name: ['to', 'readers', 'channel'],
  });
  const them = person(who);
  const channels = common(who);
  // Another person may not be in the channel that was picked.
  const place = channels.find(({ id }) => id === channel) ?? channels[0];
  const isPrivate = readers === 'pair' || !place;
  const me = person(ME)?.first;

  // A dialog starts on its button, which is no place to start a form. This
  // waits for it, and is asked again whenever the fields are put on the page.
  const { setFocus } = form;
  const startRef = useCallback(
    (fields: HTMLDivElement | null) => {
      if (!fields) return;
      const frame = requestAnimationFrame(() => setFocus(to ? 'reason' : 'to'));
      return () => cancelAnimationFrame(frame);
    },
    [setFocus, to]
  );

  const send = form.handleSubmit(({ to: whom, reason, minutes }) => {
    team.knock({
      to: whom,
      reason,
      minutes: Number(minutes),
      channel: isPrivate ? directId(whom) : place.id,
      isPrivate,
      writeIn: directId(whom),
    });
    onClose();
    void navigate(addressOf(directId(whom)));
  });

  return (
    <Dialog
      isOpen
      portal
      className="knock-form"
      title="Knock on someone’s door"
      icon={null}
      aria-describedby="knock-form-about"
      confirmText="Knock"
      onConfirm={() => void send()}
      onCancel={onClose}
      message={
        <>
          <Paragraph id="knock-form-about" mb="4">
            A call opens with a reason and a length, so they can choose how to
            answer.
          </Paragraph>
          <div ref={startRef}>
            <Form
              form={form}
              aria-label="Knock on someone’s door"
              onSubmit={() => void send()}
            >
              <Select label="Who" bind={form.field('to')} isFullwidth>
                {TEAMMATES.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}. {people.find(one => one.id === id)?.now}
                  </option>
                ))}
              </Select>
              <Input
                label="What it’s about"
                bind={form.field('reason')}
                maxLength={REASON_MAX}
                autoComplete="off"
                message={`Up to ${REASON_MAX} characters. ${them?.first} sees it before answering.`}
              />
              <Paragraph id="knock-form-length" textWeight="semibold" mb="2">
                How long
              </Paragraph>
              <FormField
                name="minutes"
                control={form.control}
                render={({ field: { value, onChange, onBlur, ref } }) => (
                  <SegmentedControl
                    className="live-call-segments knock-form-lengths"
                    aria-labelledby="knock-form-length"
                    color="primary"
                    ref={ref}
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                  >
                    {LENGTHS.map(minutes => (
                      <SegmentedControl.Segment key={minutes} value={minutes}>
                        {minutes} minutes
                      </SegmentedControl.Segment>
                    ))}
                  </SegmentedControl>
                )}
              />
              <Radios
                label="Who can read it"
                className="live-call-cards"
                bind={form.field('readers')}
              >
                <RadioCard
                  value="pair"
                  title={
                    <>
                      <Icon name="lock" size="small" />
                      Only the two of you
                    </>
                  }
                  description={`The words go in your messages with ${them?.first}.`}
                />
                <RadioCard
                  value="channel"
                  title={
                    <>
                      <Icon name="eye" size="small" />A channel you’re both in
                    </>
                  }
                  description="Everyone there can read along."
                  disabled={!place}
                />
              </Radios>
              {!isPrivate && (
                <Select
                  label="Channel"
                  bind={form.field('channel')}
                  isFullwidth
                >
                  {channels.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
              )}
            </Form>
          </div>
          <div className="live-call-note is-boxed">
            <Icon name={isPrivate ? 'lock' : 'eye'} size="small" />
            <div>
              <Paragraph textSize="7" mb="0">
                What everyone else sees
              </Paragraph>
              <Paragraph mb="0">
                {isPrivate
                  ? `${me} and ${them?.first} are in a private call.`
                  : `The call in ${place.name}, with its reason and its words.`}
              </Paragraph>
            </div>
          </div>
        </>
      }
    />
  );
}
