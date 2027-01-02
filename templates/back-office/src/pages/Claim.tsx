import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Dropzone,
  Icon,
  Input,
  Loader,
  Select,
  TextArea,
  toast,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { PaleNotice } from '../blocks/pale-tones';
import { amount, soFar } from '../composites/amount';
import { DayField } from '../composites/DayField';
import { Card, Sky } from '../composites/Page';
import { Slip } from '../composites/Slip';
import { useTitle } from '../hooks';
import type { ClaimKind, ReadReceipt } from '../office';
import { deciderOf, KINDS, ruleBroken } from '../reading';
import { service } from '../service';
import { useWork } from '../work';
import { firstName, written } from '../write';

/** `today` is the last day a receipt can have. */
const schemaFor = (today: Date) =>
  z.object({
    who: z.string(),
    what: z
      .string()
      .trim()
      .min(1, 'Say what it was for')
      .max(60, 'Keep it to 60 letters'),
    date: z
      .date()
      .nullable()
      .refine(
        day => day !== null,
        'Type the day on the receipt, like 10/04/2027'
      )
      .refine(day => !day || day <= today, 'That day hasn’t come yet'),
    amount: amount('Type an amount, like 18.50').refine(
      value => value > 0,
      'Type an amount, like 18.50'
    ),
    kind: z.enum(KINDS),
    nights: z
      .string()
      .trim()
      .regex(/^\d{0,2}$/, 'Type how many nights'),
    heads: z
      .string()
      .trim()
      .regex(/^\d{0,2}$/, 'Type how many ate'),
    note: z.string().trim().max(200, 'Keep it to 200 letters'),
  });

const asDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year!, month! - 1, date!);
};

export function Claim() {
  const { office, say, send } = useWork();
  const navigate = useNavigate();
  const [read, setRead] = useState<ReadReceipt | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [problem, setProblem] = useState('');
  const topRef = useRef<HTMLDivElement>(null);
  useTitle('Claim something back');
  const schema = useMemo(
    () => schemaFor(asDate(office.now.date)),
    [office.now.date]
  );
  const form = useForm({
    schema,
    defaultValues: {
      who: office.you,
      what: '',
      date: asDate(office.now.date),
      amount: '',
      kind: 'Travel' as ClaimKind,
      nights: '',
      heads: '',
      note: '',
    },
  });
  const [who, kind, date, typed, nights, heads] = form.watch([
    'who',
    'kind',
    'date',
    'amount',
    'nights',
    'heads',
  ]);
  const much = soFar(typed);
  const decides = firstName(deciderOf(office, { who, amount: much }).name);
  const rule =
    much && date
      ? ruleBroken(office, {
          who,
          amount: much,
          date: written(date),
          receipt: read?.receipt ?? null,
          ...(kind === 'Travel' && Number(nights)
            ? { nights: Number(nights) }
            : {}),
          ...(kind === 'Meals' && Number(heads)
            ? { heads: Number(heads) }
            : {}),
        })
      : null;

  // A day that can't be right is kept, so the form won't go with the one before.
  const leaveDay = async (day: Date | null) => {
    form.setValue('date', day);
    if (await form.trigger('date')) return;
    // Sending the form goes to the field itself, which says it there.
    setTimeout(() => {
      const why = form.getFieldState('date').error?.message;
      if (why && !document.activeElement?.matches('[aria-invalid="true"]'))
        say(why);
    }, 200);
  };

  const readIt = async (picture: File) => {
    setIsReading(true);
    setProblem('');
    try {
      const found = await service.readReceipt(picture);
      setRead(found);
      form.setValue('what', found.what);
      form.setValue('date', asDate(found.date));
      form.setValue('amount', found.amount.toFixed(2));
      form.setValue('kind', found.kind);
      form.setValue('nights', found.nights ? String(found.nights) : '');
      form.clearErrors();
      say('The receipt is read. Check what it filled in.');
    } catch {
      setProblem(
        'It couldn’t be read just now. Try again, or fill it in yourself.'
      );
    }
    setIsReading(false);
  };

  return (
    <>
      <Sky
        back={{ to: '/expenses', name: 'All claims' }}
        title="Claim something back"
        lead="Take a picture of the receipt. We fill in what we can read, and you check it."
      />
      <div className="page claim" ref={topRef}>
        <div className="claim-picture">
          {isReading ? (
            <Loader aria-label="Reading the receipt" />
          ) : read?.receipt ? (
            <>
              <Slip receipt={read.receipt} />
              <p>
                The demo never opens your picture. It reads this receipt every
                time.
              </p>
              <Button
                onClick={() => {
                  setRead(null);
                  requestAnimationFrame(() =>
                    topRef.current?.querySelector('input')?.focus()
                  );
                }}
              >
                <Icon name="camera" />
                <span>Again</span>
              </Button>
            </>
          ) : (
            <>
              <Dropzone
                accept="image/*"
                aria-label="A picture of the receipt"
                buttonLabel="Take or pick a picture"
                hint="Or drop one here"
                icon={<Icon name="camera" size="large" />}
                showFileList={false}
                onFilesChange={([picture]) => picture && void readIt(picture)}
              />
              <p role="alert">{problem}</p>
            </>
          )}
        </div>
        <Card>
          <Form
            form={form}
            className="piled"
            aria-label="The claim"
            onSubmit={async claim => {
              const nightsIn = Number(claim.nights);
              const headsIn = Number(claim.heads);
              const went = await send(
                to =>
                  to.claim({
                    who: claim.who,
                    what: claim.what,
                    amount: claim.amount,
                    date: written(claim.date!),
                    kind: claim.kind,
                    receipt: read?.receipt ?? null,
                    ...(claim.kind === 'Travel' && nightsIn
                      ? { nights: nightsIn }
                      : {}),
                    ...(claim.kind === 'Meals' && headsIn
                      ? { heads: headsIn }
                      : {}),
                    ...(claim.note ? { note: claim.note } : {}),
                  }),
                ''
              );
              if (!went) return;
              toast.success(`“${claim.what}” went to ${decides}.`);
              void navigate('/expenses');
            }}
          >
            <Select bind={form.field('who')} label="Who paid">
              {office.people.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
            <Input
              bind={form.field('what')}
              label="What for"
              autoComplete="off"
            />
            <div className="edit-pair">
              <DayField
                bind={form.field('date')}
                label="When"
                max={asDate(office.now.date)}
                onLeave={leaveDay}
              />
              <Input
                bind={form.field('amount')}
                label="How much, $"
                inputMode="decimal"
                autoComplete="off"
              />
            </div>
            <div className="edit-pair">
              <Select bind={form.field('kind')} label="Goes under">
                {KINDS.map(each => (
                  <option key={each}>{each}</option>
                ))}
              </Select>
              {kind === 'Travel' ? (
                <Input
                  bind={form.field('nights')}
                  label="Nights in a hotel"
                  inputMode="numeric"
                  autoComplete="off"
                />
              ) : kind === 'Meals' ? (
                <Input
                  bind={form.field('heads')}
                  label="How many ate"
                  inputMode="numeric"
                  autoComplete="off"
                />
              ) : null}
            </div>
            {rule ? (
              <PaleNotice className="rule">
                <strong>{rule.short}</strong>
                <p>
                  You can still send it. Say why, and {decides} will decide.
                </p>
              </PaleNotice>
            ) : null}
            <TextArea
              bind={form.field('note')}
              label="Anything to say about it"
              rows={2}
            />
            <FormSubmit
              color="primary"
              size="medium"
              isFullwidth
              isLoading={form.formState.isSubmitting}
            >
              Send it to {decides}
            </FormSubmit>
          </Form>
        </Card>
      </div>
    </>
  );
}
