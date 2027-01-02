// What one thing comes with: its bread, what's added and left out, a note for
// the kitchen and how many.
import { useNavigate, useParams } from 'react-router';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CheckboxCard,
  Checkboxes,
  NumberInput,
  RadioCard,
  Radios,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useTicket } from '../composites/useTicket';
import { useTitle } from '../composites/useTitle';
import {
  eachCents,
  isItem,
  isPlace,
  itemOf,
  listed,
  money,
  onThe,
  ring,
  useLunch,
  type Line,
} from '../lunch';
import { NotFound } from './NotFound';

const MOST = 20;
const NOTE = 80;

export function Options() {
  const room = useLunch();
  const { place = '', item, line } = useParams();
  const { tab } = useTicket(place);
  const held = tab.draft.find(({ id }) => id === line);
  const id = item ?? held?.item ?? '';
  if (!isPlace(room, place) || !isItem(id)) return <NotFound />;
  return <OptionsFor key={line ?? id} place={place} id={id} held={held} />;
}

function OptionsFor({
  place,
  id,
  held,
}: {
  place: string;
  id: string;
  held?: Line;
}) {
  const navigate = useNavigate();
  const { tab, room } = useTicket(place);
  const item = itemOf(id);
  const { breads, adds = [], without = [] } = item;
  useTitle(`${item.name} for ${tab.name}`);
  /** What's left once the rest of this order has its own. */
  const spare =
    (room.left[id] ?? Infinity) -
    tab.draft
      .filter(each => each.item === id && each.id !== held?.id)
      .reduce((sum, { count }) => sum + count, 0);
  const isOut = spare < 1;
  const most = Math.max(1, Math.min(MOST, spare));
  const form = useForm({
    schema: z.object({
      bread: z.string(),
      adds: z.array(z.string()),
      without: z.array(z.string()),
      note: z
        .string()
        .trim()
        .max(NOTE, `Keep it to ${NOTE} letters, so it fits on the screen`),
      count: z
        .number('Say how many')
        .int()
        .min(1, 'At least one')
        .max(most, `There are only ${most} left`),
    }),
    defaultValues: {
      bread: held?.bread ?? breads?.[0] ?? '',
      adds: [...(held?.adds ?? [])],
      without: [...(held?.without ?? [])],
      note: held?.note ?? '',
      count: held?.count ?? 1,
    },
  });
  const [chosen = [], count = 1] = useWatch({
    control: form.control,
    name: ['adds', 'count'],
  });
  const each = eachCents({ item: id, adds: chosen });
  const extra = each - item.cents;
  const sum = `${money(item.cents)}${extra ? ` and ${money(extra)} for ${listed(chosen.map(name => name.toLowerCase()))}` : ''}`;
  return (
    <div className="page">
      <PageHead
        back={{ to: `/till/${place}`, name: tab.name }}
        title={item.name}
      />
      <Form
        form={form}
        className="options"
        onSubmit={({ bread, ...line }) => {
          ring(place, {
            ...line,
            id: held?.id,
            item: id,
            bread: bread && bread !== breads?.[0] ? bread : undefined,
          });
          say(
            held
              ? `${item.name} changed.`
              : `${item.name} added to ${tab.name}.`
          );
          void navigate(`/till/${place}`);
        }}
      >
        <Sheet className="choices-sheet">
          {breads && (
            <Radios
              as="fieldset"
              className="choices is-thirds"
              label="Bread"
              bind={form.field('bread')}
            >
              {breads.map(name => (
                <RadioCard
                  key={name}
                  value={name}
                  title={name}
                  hasIndicator={false}
                />
              ))}
            </Radios>
          )}
          {adds.length > 0 && (
            <Checkboxes
              as="fieldset"
              className="choices is-thirds"
              label="Add"
              bind={form.field('adds')}
            >
              {adds.map(({ name, cents }) => (
                <CheckboxCard
                  key={name}
                  value={name}
                  title={name}
                  hasIndicator={false}
                >
                  <span className="choice-cents">{money(cents)}</span>
                </CheckboxCard>
              ))}
            </Checkboxes>
          )}
          {without.length > 0 && (
            <Checkboxes
              as="fieldset"
              className="choices is-thirds"
              label="Leave out"
              bind={form.field('without')}
            >
              {without.map(name => (
                <CheckboxCard
                  key={name}
                  value={name}
                  title={name}
                  hasIndicator={false}
                />
              ))}
            </Checkboxes>
          )}
          <TextArea
            label="A note for the kitchen"
            placeholder="Anything else?"
            rows={2}
            bind={form.field('note')}
          />
        </Sheet>
        <Sheet className="how-many">
          <NumberInput
            label="How many?"
            min={1}
            max={most}
            labels={{ decrease: 'One less', increase: 'One more' }}
            bind={form.field('count')}
          />
          <p className="how-much">
            <span>{count > 1 ? `${count} at ${money(each)}` : sum}</span>
            <strong>{money(each * Math.max(1, count))}</strong>
          </p>
          <p className="is-quiet">
            Takes {item.minutes} {item.minutes === 1 ? 'minute' : 'minutes'}{' '}
            {onThe(item.station)}.
          </p>
          <FormSubmit color="primary" isFullwidth disabled={isOut}>
            {isOut
              ? 'Run out'
              : held
                ? 'Save the change'
                : `Add to ${tab.name}`}
          </FormSubmit>
        </Sheet>
      </Form>
    </div>
  );
}
