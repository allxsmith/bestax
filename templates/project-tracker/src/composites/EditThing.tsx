import { useRef, useState } from 'react';
import { z } from 'zod';
import {
  Button,
  Input,
  Modal,
  Select,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import type { Thing } from '../board';
import { DayField } from './DayField';
import { LONGEST } from '../parse';
import { shelfFor } from '../reading';
import { useWork } from '../work';
import { written } from '../write';

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Say what there is to do')
    .max(LONGEST, `Keep it to ${LONGEST} letters`),
  days: z
    .string()
    .trim()
    .refine(
      text => /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= 20,
      'Type whole days, from 1 to 20'
    ),
  who: z.string(),
  area: z.string(),
  due: z.date().nullable(),
});

const UNREAD = 'Type a day like 06/12/2027';

/** Changes a thing's name, size, person, date or part. */
export function EditThing({
  thing,
  isOpen,
  onClose,
}: {
  thing: Thing;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      className="edit"
      active={isOpen}
      onClose={onClose}
      modalCardTitle="Change it"
      portal
    >
      {isOpen ? <EditForm thing={thing} onClose={onClose} /> : null}
    </Modal>
  );
}

function EditForm({ thing, onClose }: { thing: Thing; onClose: () => void }) {
  const { board, send } = useWork();
  const [year, month, date] = (thing.due ?? '').split('-').map(Number);
  const form = useForm({
    schema,
    defaultValues: {
      title: thing.title,
      days: String(thing.days),
      who: thing.who,
      area: thing.area,
      due: thing.due ? new Date(year!, month! - 1, date!) : null,
    },
  });
  // A typed day that isn't one stops the form, rather than leaving the last one.
  const [isUnread, setIsUnread] = useState(false);
  const [said, setSaid] = useState<{ id: string }[]>([]);
  const dueRef = useRef<HTMLInputElement>(null);
  const leaveDay = (isRead: boolean) => {
    setIsUnread(!isRead);
    setSaid(was => (isRead ? [] : [{ id: `${was[0]?.id ?? ''}.` }]));
  };
  return (
    <Form
      form={form}
      onSubmit={async ({ days, due, ...rest }) => {
        if (isUnread) return dueRef.current?.focus();
        const day = due && written(due);
        const went = await send(
          to =>
            to.save({
              ...rest,
              n: thing.n,
              days: Number(days),
              due: day,
              // A new date can belong to another shelf, or come after them all.
              shelf:
                day === null
                  ? null
                  : day === thing.due
                    ? thing.shelf
                    : (shelfFor(board, day)?.id ?? null),
            }),
          `${rest.title} is changed.`
        );
        if (went) onClose();
      }}
    >
      <Input bind={form.field('title')} label="What" autoComplete="off" />
      <div className="edit-pair">
        <Input
          bind={form.field('days')}
          label="Days it takes"
          inputMode="numeric"
          autoComplete="off"
        />
        <DayField
          bind={form.field('due')}
          ref={dueRef}
          label="Due"
          onLeave={leaveDay}
          message={isUnread ? UNREAD : 'Empty: it waits to be planned'}
          messageColor={isUnread ? 'danger' : undefined}
          color={isUnread ? 'danger' : undefined}
          aria-invalid={isUnread || undefined}
        />
      </div>
      <div className="edit-pair">
        <Select bind={form.field('who')} label="Who">
          {board.people.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <Select bind={form.field('area')} label="Part of">
          {board.areas.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </div>
      <StatusRegion items={said} describe={() => UNREAD} />
      <div className="edit-foot">
        <FormSubmit
          color="primary"
          isRounded
          isLoading={form.formState.isSubmitting}
        >
          Save
        </FormSubmit>
        <Button type="button" isRounded onClick={onClose}>
          Never mind
        </Button>
      </div>
    </Form>
  );
}
