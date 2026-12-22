import { useState, type FormEvent } from 'react';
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

/**
 * Puts something aside under a name: tickets at the door, or a record.
 * Nothing is sent and nothing is charged. Hand the name and the count to your
 * own shop where `setHeld` is called, or point the buttons that open this at
 * the shop you sell through.
 */
export function HoldDialog({
  title,
  line,
  price,
  unit,
  held: heldLine,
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
  onClose: () => void;
}) {
  const [count, setCount] = useState(1);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const [held, setHeld] = useState(false);
  const several = `${count} ${unit}${count === 1 ? '' : 's'}`;

  const hold = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setProblem('Add the name to hold them under.');
      return;
    }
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
          <Paragraph mb="4">{line}</Paragraph>
          <Input
            label="Name"
            autoComplete="name"
            iconLeftName="user"
            value={name}
            onChange={event => {
              setName(event.target.value);
              setProblem('');
            }}
            message={problem || undefined}
            messageColor="danger"
            color={problem ? 'danger' : undefined}
            aria-invalid={problem ? true : undefined}
          />
          <Block mt="4">
            <Numberinput
              label="How many"
              value={count}
              min={1}
              max={6}
              onChange={value => setCount(value ?? 1)}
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
              <Button onClick={onClose}>Cancel</Button>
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
