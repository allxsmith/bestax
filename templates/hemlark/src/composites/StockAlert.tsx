import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  Icon,
  Input,
  Paragraph,
  Select,
  Strong,
} from '@allxsmith/bestax-bulma';
import { alerts } from '../alerts';
import { api } from '../api';
import { useSession } from '../blocks/auth-kit';
import type { Piece } from '../data/products';
import { isEmail } from '../forms';
import { lineId, useStock } from '../stores';
import { focusOn } from './focus';
import { useSay } from './useSay';

const FIELD = 'alert-email';

/** For a size that has sold out: an email when it is back, and a color that has it now. */
export function StockAlert({
  piece,
  color,
  onPick,
}: {
  piece: Piece;
  color: string;
  /** Shows the piece in another color, with this size picked. */
  onPick: (color: string, size: string) => void;
}) {
  const user = useSession()?.user;
  const stock = useStock();
  const gone = piece.sizes.filter(size => stock(piece, color, size) === 0);
  const [picked, setPicked] = useState<string>();
  const [email, setEmail] = useState(user?.email ?? '');
  const [problem, setProblem] = useState<string>();
  const [sending, setSending] = useState(false);
  const [told, setTold] = useState('');
  const [say, said] = useSay();
  const refuse = (why: string) => {
    setProblem(why);
    say(why);
    focusOn(FIELD);
  };
  const tell = (what: string) => {
    setTold(what);
    say(what);
  };
  if (gone.length === 0) return null;

  const size = picked !== undefined && gone.includes(picked) ? picked : gone[0];
  const other = piece.colors.find(
    each => each.name !== color && stock(piece, each.name, size) > 0
  );
  const what = `${piece.name} in ${color}, ${size}`;
  const ask = async (event: FormEvent) => {
    event.preventDefault();
    const to = email.trim();
    if (!isEmail(to)) {
      refuse('Enter an email like name@example.com.');
      return;
    }
    const alert = `${lineId(piece.id, color, size)} ${to.toLowerCase()}`;
    if (alerts.get().includes(alert)) {
      tell(`You’re already on the list for the ${what}.`);
      return;
    }
    setSending(true);
    try {
      await api.alert({
        to,
        subject: `We’ll tell you when the ${piece.name} is back`,
        text: `You asked about the ${what}. A real shop would write once, the day it lands. This is a demo, so nothing will.`,
        link: `/products/${piece.id}?color=${encodeURIComponent(color)}`,
      });
      alerts.set([...alerts.get(), alert]);
      tell(`You’re on the list for the ${what}.`);
    } catch {
      refuse('That didn’t send. Try again in a moment.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Box shadow="shadowless" bgColor="primary" backgroundColorShade="soft">
        <Strong display="block" mb="1">
          <Icon name="bell" size="small" /> Your size sold out?
        </Strong>
        <Paragraph mb="4">
          The next run is on the cutting table. We write once, the day it lands.
        </Paragraph>
        <form noValidate onSubmit={event => void ask(event)}>
          <Columns gap="2" mb="0">
            <Column isNarrowTablet>
              <Select
                aria-label="Size"
                isFullwidth
                value={size}
                onChange={event => {
                  setPicked(event.target.value);
                  setTold('');
                }}
              >
                {gone.map(each => (
                  <option key={each} value={each}>
                    Size {each}
                  </option>
                ))}
              </Select>
            </Column>
            <Column>
              <Input
                id={FIELD}
                type="email"
                aria-label="Email"
                autoComplete="email"
                placeholder="you@example.com"
                iconLeftName="envelope"
                value={email}
                onChange={event => {
                  setEmail(event.target.value);
                  setProblem(undefined);
                  setTold('');
                }}
                color={problem ? 'danger' : undefined}
                message={problem}
                aria-invalid={problem ? true : undefined}
                messageColor="danger"
              />
            </Column>
            <Column isNarrowTablet>
              <Button
                type="submit"
                color="primary"
                isFullwidth
                isLoading={sending}
              >
                Tell me
              </Button>
            </Column>
          </Columns>
        </form>
        {said}
        {told && (
          <Paragraph mt="3">
            <Icon name="circle-check" size="small" /> {told}
          </Paragraph>
        )}
      </Box>
      {other && (
        <Paragraph mb="5">
          In a hurry? {other.name} in {size} is in stock.{' '}
          <Button size="small" onClick={() => onPick(other.name, size)}>
            Show me {other.name}
          </Button>
        </Paragraph>
      )}
    </>
  );
}
