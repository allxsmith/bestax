import { useState, type FormEvent } from 'react';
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

/**
 * Letters from the field, over the footer of every page. Nothing is sent:
 * hand the address to your own mailing list where `setJoined` is called.
 */
export function Letters() {
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [joined, setJoined] = useState('');

  const join = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setProblem('Add an address like you@example.com.');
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
              <Paragraph>
                <Icon name="circle-check" textColor="success" /> Thank you. The
                next letter goes to {joined}.
              </Paragraph>
            )}
          </div>
          {!joined && (
            <form noValidate onSubmit={join}>
              <Input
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
