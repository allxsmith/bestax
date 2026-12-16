import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Buttons,
  Control,
  Field,
  Icon,
  Input,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { IconTile } from '../blocks/marketing-kit';

/**
 * The closing sign-up: a work email and a button, then a note to check the
 * inbox. It's a mock that sends nothing, so point `start` at your sign-up
 * API. Sending moves focus to the note, each resend says how many times it
 * went, and using another email puts focus back in the field.
 */
export function SignUp() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [sends, setSends] = useState(0);
  const fieldRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const changedRef = useRef(false);

  useEffect(() => {
    // Only after the reader has sent or gone back, never on the first render.
    if (!changedRef.current) return;
    if (sent) noteRef.current?.focus();
    else fieldRef.current?.focus();
  }, [sent]);

  const start = (event: FormEvent) => {
    event.preventDefault();
    changedRef.current = true;
    setSends(1);
    setSent(true);
  };

  if (sent) {
    return (
      <Box
        shadow="shadowless"
        bgColor="success"
        backgroundColorShade="soft"
        display="flex"
        alignItems="flex-start"
        gap="3"
        mb="0"
      >
        <IconTile name="envelope-circle-check" tone="success" />
        <div>
          {/* Focus lands on the note and the address together, so a screen
              reader says where the link went. */}
          <div ref={noteRef} tabIndex={-1}>
            <Strong display="block">Check your inbox</Strong>
            <Paragraph>
              We sent a link to <Strong>{email}</Strong> to set up your
              workspace. It works for 24 hours.
            </Paragraph>
          </div>
          <Span role="status" display="block" textSize="7">
            {sends > 1 ? `Sent ${sends} times.` : ''}
          </Span>
          <Buttons mt="3" mb="0">
            <Button size="small" onClick={() => setSends(n => n + 1)}>
              <Icon name="rotate-right" />
              <span>Send it again</span>
            </Button>
            <Button size="small" color="ghost" onClick={() => setSent(false)}>
              Use another email
            </Button>
          </Buttons>
        </div>
      </Box>
    );
  }

  return (
    <form onSubmit={start}>
      <Field grouped="multiline">
        <Control isExpanded iconLeftName="envelope">
          <Input
            ref={fieldRef}
            type="email"
            required
            placeholder="you@company.example"
            aria-label="Work email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
          />
        </Control>
        <Control>
          <Button type="submit" color="primary">
            <span>Get started free</span>
            <Icon name="arrow-right" />
          </Button>
        </Control>
      </Field>
      <Paragraph textSize="7" textColor="grey">
        <Icon name="lock" size="small" /> No card needed. We will never share
        your email.
      </Paragraph>
    </form>
  );
}
