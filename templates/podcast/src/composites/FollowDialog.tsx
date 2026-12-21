import { useState, type FormEvent } from 'react';
import {
  Button,
  Control,
  Divider,
  Field,
  Icon,
  Input,
  Modal,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { SHOW } from '../content';

const EMAIL = /^\S+@\S+\.\S+$/;

/**
 * Two ways to follow the show: copy its feed into a podcast app, or leave
 * an email. Nothing leaves the page: hand the address to your mailing list.
 */
export function FollowDialog({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState(false);

  const copy = () => {
    void navigator.clipboard
      ?.writeText(SHOW.feed)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setProblem('Enter an email address, like you@example.com.');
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
      <Paragraph textSize="7">
        Paste this feed into any podcast app, and new episodes arrive on their
        own.
      </Paragraph>
      <Field hasAddons>
        <Control isExpanded hasIconsLeft iconLeftName="square-rss">
          <Input readOnly aria-label="The show’s feed" value={SHOW.feed} />
        </Control>
        <Control>
          <Button color="primary" onClick={copy}>
            <Icon name={copied ? 'check' : 'copy'} />
            <span role="status">{copied ? 'Copied' : 'Copy'}</span>
          </Button>
        </Control>
      </Field>
      <Divider>or</Divider>
      <Paragraph mb="1">
        <Strong>By email</Strong>
      </Paragraph>
      <Paragraph textSize="7">
        One email when an episode comes out, and nothing else.
      </Paragraph>
      {sent ? (
        <Paragraph role="status" textColor="success" colorShade="on-scheme">
          <Icon name="circle-check" /> You’re signed up. The next episode comes
          to {email.trim()}.
        </Paragraph>
      ) : (
        <form noValidate onSubmit={submit}>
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
              role="alert"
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
