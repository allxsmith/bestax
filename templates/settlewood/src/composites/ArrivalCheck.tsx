import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Control,
  Field,
  Icon,
  Input,
  Paragraph,
  StatusRegion,
  Strong,
} from '@allxsmith/bestax-bulma';
import { STORE, regionOf } from '../data';
import { arrival, shortDay, weeksLine } from '../delivery';
import { sayIt, useSay } from './say';

/** What a ZIP code's delivery comes to, in a line. */
function answerFor(zip: string) {
  const region = regionOf(zip);
  if (!region)
    return { ok: false, line: 'Type a five-digit ZIP code, such as 97488.' };
  const days = arrival(region);
  if (!days || !region.weeks)
    return {
      ok: false,
      line: `We quote delivery to ${region.label}. Write to ${STORE.email}.`,
    };
  return {
    ok: true,
    line: `Delivers to ${zip} in ${weeksLine(region.weeks)}, between ${shortDay(days.from)} and ${shortDay(days.to)}.`,
  };
}

/** When a sofa ordered today could reach a ZIP code. */
export function ArrivalCheck() {
  const [zip, setZip] = useState('');
  const [answer, setAnswer] = useState<ReturnType<typeof answerFor>>();
  const [said, say] = useSay();
  const check = (event: FormEvent) => {
    event.preventDefault();
    const next = answerFor(zip.trim());
    setAnswer(next);
    say(next.line);
  };
  return (
    <Box p="4">
      <Paragraph mb="3">
        <Icon name="hammer" textColor="primary" colorShade="on-scheme" />{' '}
        <Strong>Made for you, then brought to your room</Strong>
      </Paragraph>
      <form onSubmit={check} noValidate>
        <Field hasAddons mb="2">
          <Control isExpanded>
            <Input
              aria-label="ZIP code"
              placeholder="ZIP code"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              value={zip}
              onChange={event => setZip(event.target.value)}
            />
          </Control>
          <Control>
            <Button type="submit">Check</Button>
          </Control>
        </Field>
      </form>
      <Paragraph
        textSize="7"
        data-testid="arrival"
        textColor={answer?.ok ? 'success' : undefined}
        colorShade={answer?.ok ? 'on-scheme' : undefined}
      >
        {answer?.line}
      </Paragraph>
      <StatusRegion items={said} describe={sayIt} />
    </Box>
  );
}
