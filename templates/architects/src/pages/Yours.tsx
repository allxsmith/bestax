import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import {
  Box,
  Button,
  Container,
  Input,
  Numberinput,
  Paragraph,
  StatusRegion,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Beside } from '../composites/Beside.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { Problem } from '../composites/Problem.tsx';
import { PHONE as NARROW, useIsUnder } from '../composites/useIsUnder.ts';
import { A_FOOT, guess, LEAST, MOST, type Size } from '../costs.ts';
import { dollars, figure, inFeet } from '../format.ts';
import type { Inquiry } from '../inquiries/types.ts';
import { PHONE } from '../site.ts';
import { useYours, type Draft } from '../yours.tsx';

const EMPTY: Draft = { where: '', problem: '', name: '', contact: '' };

const schema = z.object({
  where: z.string().trim().min(1, 'Tell us where it is, or would be'),
  problem: z.string().trim(),
  name: z.string().trim().min(1, 'Tell us who to write back to'),
  contact: z
    .string()
    .trim()
    .refine(
      value =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ||
        value.replace(/\D/g, '').length >= 7,
      'Give us an email address, or a number like 555-0163'
    ),
});

const SIZES: { key: keyof Size; label: string; unit?: string }[] = [
  { key: 'wide', label: 'Wide', unit: 'ft' },
  { key: 'deep', label: 'Deep', unit: 'ft' },
  { key: 'floors', label: 'Floors' },
];

const textOf = ({ text }: { text: string }) => text;

/** How big, and about what that costs. */
function HowBig() {
  const { size, setSize } = useYours();
  const { area, low, high } = guess(size);
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);
  const change = (key: keyof Size, value: number) => {
    const next = { ...size, [key]: value };
    const cost = guess(next);
    setSize({ [key]: value });
    setSaid([
      {
        id: Object.values(next).join(),
        text: `About ${dollars(cost.low)} to ${dollars(cost.high)}`,
      },
    ]);
  };
  return (
    <section>
      <Title as="h2">How big?</Title>
      <div className="sizes">
        {SIZES.map(({ key, label, unit }) => (
          <div key={key} className={unit ? 'has-unit' : undefined}>
            <Numberinput
              label={
                <>
                  {label}
                  {unit && <span className="is-sr-only">, in feet</span>}
                </>
              }
              min={LEAST[key]}
              max={MOST[key]}
              value={size[key]}
              onChange={value => change(key, value)}
              labels={{
                increase: `More, ${label.toLowerCase()}`,
                decrease: `Less, ${label.toLowerCase()}`,
              }}
            />
            {unit && (
              <span className="unit" aria-hidden>
                {unit}
              </span>
            )}
          </div>
        ))}
      </div>
      <Box className="guess">
        <Paragraph>{figure(area)} square feet, about</Paragraph>
        <Paragraph className="guess-cost">
          {dollars(low)} to {dollars(high)}
        </Paragraph>
        <Paragraph>
          That’s {dollars(A_FOOT.low)} to {dollars(A_FOOT.high)} a square foot,
          which is what our homes have cost. Our part is a tenth, inside that.
        </Paragraph>
      </Box>
      <StatusRegion items={said} describe={textOf} />
      <Paragraph className="quiet">
        It’s a guess, so you know whether to call. It isn’t a price.
      </Paragraph>
    </section>
  );
}

/** What they wrote, once it's gone. */
function Sent({ inquiry, onAgain }: { inquiry: Inquiry; onAgain: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} className="sent">
      <Title as="h2">Ines has it, {inquiry.name.split(' ')[0]}</Title>
      <Paragraph>
        {inFeet(inquiry.size)}.
        <br />
        Where: {inquiry.where}
      </Paragraph>
      <Paragraph>
        She reads these on Mondays and will answer you at {inquiry.contact}. The
        first visit is free.
      </Paragraph>
      <Button onClick={onAgain}>Tell us about another</Button>
    </div>
  );
}

/** A few words about it. */
function TellUs({
  hasFocus,
}: {
  /** Whether it opens on its first field, in place of what was sent. */
  hasFocus: boolean;
}) {
  const { size, draft, keepDraft, message, send } = useYours();
  const form = useForm({ schema, defaultValues: draft ?? EMPTY });

  useEffect(() => {
    if (hasFocus) form.setFocus('where');
  }, [hasFocus, form]);

  // Looking at the street again keeps what was typed.
  useEffect(
    () => () => {
      keepDraft(form.getValues());
    },
    [keepDraft, form]
  );

  const sendIt = async (values: z.output<typeof schema>) => {
    // What was typed stays, and the button goes back to work.
    if (!(await send({ ...values, size })))
      form.reset(values, { keepValues: true, keepIsSubmitted: true });
  };

  return (
    <>
      <Title as="h2">Tell us about it</Title>
      <Form form={form} onSubmit={sendIt} className="tell">
        {message?.is === 'failed' && (
          <Problem
            text={`That didn’t send, and Ines hasn’t seen it. Try again, or call ${PHONE}.`}
          />
        )}
        <Input
          bind={form.field('where')}
          label="Where is it?"
          placeholder="The lane behind the mill, Saltmarsh"
          autoComplete="off"
        />
        <TextArea
          bind={form.field('problem')}
          label="What isn’t working now?"
          placeholder="Too dark, too small, too many stairs"
          rows={3}
        />
        <div className="two">
          <Input
            bind={form.field('name')}
            label="Your name"
            autoComplete="name"
          />
          <Input
            bind={form.field('contact')}
            label="Email or phone"
            placeholder="Whichever you’ll answer"
            autoComplete="email"
          />
        </div>
        <FormSubmit
          color="primary"
          isFullwidth
          isLoading={message?.is === 'sending'}
        >
          Send it
        </FormSubmit>
      </Form>
      <Paragraph className="quiet">
        Ines reads these on Mondays and writes back herself. The first visit is
        free.
      </Paragraph>
    </>
  );
}

/** The visitor's building on the street, what it might cost, and a way to ask. */
export function Yours() {
  const { size, message, startAgain } = useYours();
  const isNarrow = useIsUnder(NARROW);
  const [isAnother, setIsAnother] = useState(false);
  return (
    <Container className="page">
      <PageHead title="Yours would stand about here" />
      <Beside size={size} long={isNarrow ? 116 : 176} />
      <div className="pair is-yours">
        <HowBig />
        <section>
          {message?.is === 'sent' ? (
            <Sent
              inquiry={message.inquiry}
              onAgain={() => {
                startAgain();
                setIsAnother(true);
              }}
            />
          ) : (
            <TellUs hasFocus={isAnother} />
          )}
        </section>
      </div>
    </Container>
  );
}
