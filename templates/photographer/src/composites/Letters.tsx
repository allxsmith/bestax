import { useRef, useState, type FormEvent } from 'react';
import {
  Block,
  Button,
  Column,
  Columns,
  Icon,
  Input,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { focusOnArrival } from './focusOnArrival';
import { useSay } from './useSay';

/**
 * Letters from the field, over the footer of every page. Nothing is sent:
 * hand the address to your own mailing list where `setJoined` is called.
 */
export function Letters() {
  const [email, setEmail] = useState('');
  const fieldRef = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState('');
  const [say, said] = useSay();
  const [joined, setJoined] = useState('');

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const wrong = 'Add an address like you@example.com.';
      setProblem(wrong);
      say(wrong);
      fieldRef.current?.focus();
      return;
    }
    setJoined(email.trim());
  };

  return (
    <Band aria-labelledby="letters">
      <Columns isDesktop isVCentered gap="6">
        <Column>
          <Title
            as="h2"
            id="letters"
            textSize="4"
            fontFamily="secondary"
            textWeight="medium"
            mb="2"
          >
            Letters from the field
          </Title>
          <Paragraph>
            A few emails a year: new work, print releases and workshop dates.
          </Paragraph>
        </Column>
        <Column>
          <div role="status">
            {joined && (
              <div ref={focusOnArrival} tabIndex={-1}>
                <Paragraph>
                  <Icon name="circle-check" textColor="success" /> Thank you.
                  The next letter goes to {joined}.
                </Paragraph>
              </div>
            )}
          </div>
          {!joined && (
            <form noValidate onSubmit={join}>
              {said}
              <Input
                ref={fieldRef}
                label="Email"
                type="email"
                autoComplete="email"
                iconLeftName="envelope"
                value={email}
                onChange={event => {
                  setEmail(event.target.value);
                  setProblem('');
                }}
                message={problem || undefined}
                messageColor="danger"
                color={problem ? 'danger' : undefined}
                aria-invalid={problem ? true : undefined}
              />
              <Block mt="3" mb="0">
                <Button type="submit" color="primary">
                  Join
                </Button>
              </Block>
            </form>
          )}
        </Column>
      </Columns>
    </Band>
  );
}
