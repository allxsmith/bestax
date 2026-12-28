// Adding a deal, in a modal card.
import { z } from 'zod';
import { Column, Columns, Input, Select } from '@allxsmith/bestax-bulma';
import { useForm } from '@allxsmith/bestax-forms';
import { crmApi } from '../api';
import {
  SERVICES,
  STAGES,
  TEAM,
  TODAY,
  type PersonId,
  type Service,
  type Stage,
} from '../data/seed';
import { addDays } from '../dates';
import { DayInput, dayPicked, toDate } from './DayInput';
import { FormCard } from './FormCard';
import { useCrm } from './useCrm';

/** `48,000` or `$48000` as a number, or NaN. */
const readDollars = (text: string) =>
  text.trim() ? Number(text.replace(/[$,\s]/g, '')) : NaN;

/** What a deal has to have, with what to say beside the field when it doesn't. */
const schema = z.object({
  company: z
    .string()
    .trim()
    .min(1, 'Pick a company, or type a new one’s name.'),
  name: z
    .string()
    .trim()
    .min(1, 'Give the deal a name, so the team knows the work.'),
  value: z
    .string()
    .refine(
      text => readDollars(text) > 0,
      'Enter dollars as a number, such as 48000.'
    )
    .transform(readDollars),
  close: dayPicked('Pick the day you expect to sign it.'),
  stage: z.custom<Stage>(),
  owner: z.custom<PersonId>(),
  service: z.custom<Service>(),
});

export function AddDeal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (id: string) => void;
}) {
  const { companies, person } = useCrm();
  const form = useForm({
    schema,
    defaultValues: {
      company: '',
      name: '',
      value: '',
      close: toDate(addDays(TODAY, 60)),
      stage: 'Discovery',
      owner: 'me',
      service: SERVICES[0],
    },
    // The line over the form takes the focus, not the first field.
    shouldFocusError: false,
  });

  return (
    <FormCard
      id="add-deal"
      title="Add a deal"
      submitLabel="Add the deal"
      until="the deal can go on the board"
      form={form}
      open={open}
      onClose={onClose}
      send={async deal => {
        const { id } = await crmApi.addDeal(deal);
        onAdded(id);
        onClose();
      }}
    >
      <Input
        label="Company"
        bind={form.field('company')}
        list="company-names"
        autoComplete="off"
        iconLeftName="building"
        message="Pick one, or type a new name to add it."
      />
      <datalist id="company-names">
        {companies.map(c => (
          <option key={c.id} value={c.name} />
        ))}
      </datalist>
      <Input
        label="Deal name"
        bind={form.field('name')}
        placeholder="Such as: Depot network review"
      />
      <Columns mb="0">
        <Column>
          <Input
            label="Value, in dollars"
            bind={form.field('value')}
            inputMode="numeric"
            iconLeftName="dollar-sign"
          />
        </Column>
        <Column>
          <DayInput
            label="Expected close"
            bind={form.field('close')}
            from={TODAY}
          />
        </Column>
      </Columns>
      <Columns mb="0">
        <Column>
          <Select label="Stage" bind={form.field('stage')} isFullwidth>
            {STAGES.filter(stage => stage !== 'Signed').map(stage => (
              <option key={stage}>{stage}</option>
            ))}
          </Select>
        </Column>
        <Column>
          <Select label="Owner" bind={form.field('owner')} isFullwidth>
            {(Object.keys(TEAM) as PersonId[]).map(id => (
              <option key={id} value={id}>
                {person(id)}
              </option>
            ))}
          </Select>
        </Column>
        <Column>
          <Select label="Service" bind={form.field('service')} isFullwidth>
            {SERVICES.map(service => (
              <option key={service}>{service}</option>
            ))}
          </Select>
        </Column>
      </Columns>
    </FormCard>
  );
}
