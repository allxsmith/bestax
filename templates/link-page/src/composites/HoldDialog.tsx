import { useRef, useState, type FormEvent } from 'react';
import {
  Block,
  Button,
  Buttons,
  Flex,
  Icon,
  Input,
  Modal,
  Numberinput,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { useSay } from './useSay';

/**
 * Puts something aside under a name: tickets at the door, or a record.
 * Nothing is sent and nothing is charged. Hand the name, the count and the
 * address to your own shop where `setHeld` is called, or point the buttons that open this at
 * the shop you sell through.
 */
export function HoldDialog({
  title,
  line,
  price,
  unit,
  held: heldLine,
  asksEmail,
  onClose,
}: {
  title: string;
  /** What it is, and when it's paid for. */
  line: string;
  price: number;
  /** What one is called: "ticket", "record". */
  unit: string;
  /** What happens next, after the thank-you. */
  held: string;
  /** Asks for an address too, for something that's written about or mailed. */
  asksEmail?: boolean;
  onClose: () => void;
}) {
  const [count, setCount] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState<{ name?: string; email?: string }>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [held, setHeld] = useState(false);
  const [say, said] = useSay();
  const several = `${count} ${unit}${count === 1 ? '' : 's'}`;

  const hold = (event: FormEvent) => {
    event.preventDefault();
    const found = {
      name: name.trim() ? undefined : 'Add the name to hold them under.',
      email:
        !asksEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
          ? undefined
          : 'Add an address like you@example.com.',
    };
    setProblem(found);
    if (found.name || found.email)
      say([found.name, found.email].filter(Boolean).join(' '));
    if (found.name) return nameRef.current?.focus();
    if (found.email) return emailRef.current?.focus();
    setHeld(true);
  };

  return (
    <Modal active onClose={onClose} type="card" modalCardTitle={title}>
      <div role="status">
        {held && (
          <Paragraph mb="4">
            <Icon name="circle-check" textColor="success" /> Held: {several} for{' '}
            {name.trim()}. {heldLine}
          </Paragraph>
        )}
      </div>
      {held ? (
        <Button color="primary" onClick={onClose} autoFocus>
          Done
        </Button>
      ) : (
        <form noValidate onSubmit={hold}>
          {said}
          <Paragraph mb="4">{line}</Paragraph>
          <Input
            ref={nameRef}
            label="Name"
            autoComplete="name"
            iconLeftName="user"
            value={name}
            onChange={event => {
              setName(event.target.value);
              setProblem({ ...problem, name: undefined });
            }}
            message={problem.name}
            messageColor="danger"
            color={problem.name ? 'danger' : undefined}
            aria-invalid={problem.name ? true : undefined}
          />
          {asksEmail && (
            <Block mt="4" mb="0">
              <Input
                ref={emailRef}
                label="Email"
                type="email"
                autoComplete="email"
                iconLeftName="envelope"
                value={email}
                onChange={event => {
                  setEmail(event.target.value);
                  setProblem({ ...problem, email: undefined });
                }}
                message={problem.email}
                messageColor="danger"
                color={problem.email ? 'danger' : undefined}
                aria-invalid={problem.email ? true : undefined}
              />
            </Block>
          )}
          <Block mt="4">
            <Numberinput
              label="How many"
              value={count}
              min={1}
              max={6}
              onChange={value => setCount(Math.round(value ?? 1))}
            />
          </Block>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap="3"
            mt="5"
          >
            <Span textSize="4" textWeight="semibold">
              ${price * count}
            </Span>
            <Buttons mb="0">
              <Button type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" color="primary">
                Hold {several}
              </Button>
            </Buttons>
          </Flex>
        </form>
      )}
    </Modal>
  );
}
