import { useState, type FormEvent } from 'react';
import {
  Button,
  Control,
  CopyButton,
  Divider,
  Field,
  Icon,
  Input,
  Modal,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { SHOW } from '../content';
import { focusOnArrival } from './focusOnArrival';
import { useSay } from './useSay';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Two ways to follow the show: copy its feed into a podcast app, or leave
 * an email. Nothing leaves the page: hand the address to your mailing list.
 */
export function FollowDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState(false);
  const [say, said] = useSay();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL.test(email.trim())) {
      const wrong = 'Enter an email address, like you@example.com.';
      setProblem(wrong);
      say(wrong);
      return;
    }
    setProblem('');
    setSent(true);
  };

  return (
    <Modal
      active
      type="card"
      onClose={onClose}
      modalCardTitle={`Follow ${SHOW.name}`}
    >
      <Paragraph mb="1">
        <Strong>In your podcast app</Strong>
      </Paragraph>
      <Paragraph textSize="7" mb="4">
        Paste this feed into any podcast app, and new episodes arrive on their
        own.
      </Paragraph>
      <Field hasAddons>
        <Control isExpanded hasIconsLeft iconLeftName="square-rss">
          <Input readOnly aria-label="The show’s feed" value={SHOW.feed} />
        </Control>
        <Control>
          <CopyButton value={SHOW.feed} color="primary" />
        </Control>
      </Field>
      <Divider />
      <Paragraph mb="1">
        <Strong>By email</Strong>
      </Paragraph>
      <Paragraph textSize="7">
        One email when an episode comes out, and nothing else.
      </Paragraph>
      {sent ? (
        <div ref={focusOnArrival} tabIndex={-1}>
          <Paragraph textColor="success" colorShade="on-scheme">
            <Icon name="circle-check" /> You’re signed up. The next episode
            comes to {email.trim()}.
          </Paragraph>
        </div>
      ) : (
        <form noValidate onSubmit={submit}>
          {said}
          <Field hasAddons mb="1">
            <Control isExpanded hasIconsLeft iconLeftName="envelope">
              <Input
                type="email"
                aria-label="Your email address"
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? 'follow-problem' : undefined}
                color={problem ? 'danger' : undefined}
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
              />
            </Control>
            <Control>
              <Button type="submit">Sign up</Button>
            </Control>
          </Field>
          {problem && (
            <Paragraph
              id="follow-problem"
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
            >
              {problem}
            </Paragraph>
          )}
        </form>
      )}
    </Modal>
  );
}
