import { useState, type FormEvent } from 'react';
import {
  Button,
  Control,
  Field,
  Icon,
  Input,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { focusOnArrival } from './focusOnArrival';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The Sunday letter's sign-up, on a primary band: an email field and a
 * button, a line under them when the address won't do, and a word of thanks
 * in their place once it's sent. Nothing leaves the page: hand `onSubmit`'s
 * address to your mailing list.
 */
export function Letter() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setError('Enter an email address, like you@example.com.');
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <CallToAction
      layout="centered"
      icon="envelope-open-text"
      titleId="letter"
      title="The Sunday letter"
      text="One email a week: the best of what we published, a story we loved elsewhere, and a note from the editors."
      actions={
        sent ? (
          <div ref={focusOnArrival} tabIndex={-1}>
            <Paragraph textColor="white" textWeight="semibold">
              <Icon name="circle-check" /> You’re on the list. The next letter
              goes out Sunday.
            </Paragraph>
          </div>
        ) : (
          <form noValidate onSubmit={submit}>
            <Field hasAddons>
              <Control isExpanded hasIconsLeft iconLeftName="envelope">
                <Input
                  type="email"
                  aria-label="Your email address"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'letter-error' : undefined}
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                />
              </Control>
              <Control>
                <Button type="submit" color="white">
                  Get the letter
                </Button>
              </Control>
            </Field>
            {error && (
              <Paragraph
                id="letter-error"
                textColor="white"
                mt="2"
                role="alert"
              >
                <Icon name="circle-exclamation" /> {error}
              </Paragraph>
            )}
          </form>
        )
      }
    />
  );
}
