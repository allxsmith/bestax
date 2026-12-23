// A new message to a teacher or the office. Once it's sent, its conversation
// opens, and the page there says it went.
import { Input, Select, TextArea } from '@allxsmith/bestax-bulma';
import { useNavigate } from 'react-router';
import { portalApi } from '../api';
import { TEACHERS } from '../data/seed';
import { FormCard } from './FormCard';
import { usePortal } from './usePortal';

export function WriteMessage({
  open,
  onClose,
  to,
}: {
  open: boolean;
  onClose: () => void;
  /** Who it starts addressed to. */
  to?: string;
}) {
  const navigate = useNavigate();
  const { refresh } = usePortal();
  return (
    <FormCard
      id="write-message"
      title="New message"
      submitLabel="Send"
      open={open}
      onClose={onClose}
      check={form => ({
        ...(!String(form.get('subject')).trim() && {
          subject: 'Say in a few words what it’s about.',
        }),
        ...(!String(form.get('text')).trim() && {
          text: 'Write a few words first.',
        }),
      })}
      send={async form => {
        const { id } = await portalApi.write(
          String(form.get('to')),
          String(form.get('subject')),
          String(form.get('text'))
        );
        // Loaded first, so the page it opens on has the conversation.
        await refresh();
        await navigate(`/app/messages/${id}`, { state: { sent: true } });
      }}
    >
      {wrong => (
        <>
          <Select label="To" name="to" isFullwidth defaultValue={to}>
            {TEACHERS.map(one => (
              <option key={one.with} value={one.with}>
                {one.with}, {one.role}
              </option>
            ))}
          </Select>
          <Input
            label="Subject"
            name="subject"
            required
            color={wrong.subject ? 'danger' : undefined}
            aria-invalid={wrong.subject ? true : undefined}
            message={wrong.subject}
            messageColor="danger"
          />
          <TextArea
            label="Message"
            name="text"
            rows={5}
            required
            color={wrong.text ? 'danger' : undefined}
            aria-invalid={wrong.text ? true : undefined}
            message={wrong.text}
            messageColor="danger"
          />
        </>
      )}
    </FormCard>
  );
}
