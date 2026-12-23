// Adding a deal, in a modal card. What's wrong shows beside each field and in
// a line over the form, which takes focus so it's heard.
import { useState, type FormEvent } from 'react';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Input,
  Modal,
  Select,
} from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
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
import { DayInput } from './DayInput';
import { ErrorNote } from './ErrorNote';
import { useCrm } from './useCrm';

interface Wrong {
  company?: string;
  name?: string;
  value?: string;
  close?: string;
}

/** `48,000` or `$48000` as a number, or NaN. */
const readDollars = (text: string) =>
  text.trim() ? Number(text.replace(/[$,\s]/g, '')) : NaN;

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
  const [wrong, setWrong] = useState<Wrong>({});
  const [failed, setFailed] = useState<string>();
  const [busy, setBusy] = useState(false);
  // The modal stays mounted while it's closed, so each opening starts a
  // fresh form, with no last entry and no last error.
  const [opening, setOpening] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOpening(n => n + 1);
      setWrong({});
      setFailed(undefined);
    }
  }
  const count = Object.keys(wrong).length;
  // Each try shows its own error, so each moves focus to it.
  const [tries, setTries] = useState(0);

  // A form that's sending stays open, so what comes back has a place to show.
  const close = () => {
    if (!busy) onClose();
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const value = readDollars(text('value'));
    const found: Wrong = {
      ...(!text('company') && {
        company: 'Pick a company, or type a new one’s name.',
      }),
      ...(!text('name') && {
        name: 'Give the deal a name, so the team knows the work.',
      }),
      ...(!(value > 0) && {
        value: 'Enter dollars as a number, such as 48000.',
      }),
      ...(!text('close') && { close: 'Pick the day you expect to sign it.' }),
    };
    setWrong(found);
    setFailed(undefined);
    if (Object.keys(found).length) {
      setTries(n => n + 1);
      return;
    }
    setBusy(true);
    try {
      const { id } = await crmApi.addDeal({
        company: text('company'),
        name: text('name'),
        value,
        stage: text('stage') as Stage,
        owner: text('owner') as PersonId,
        service: text('service') as Service,
        close: text('close'),
      });
      onClose();
      // After the close, which may change the address and cut a reload short.
      onAdded(id);
    } catch (error) {
      setFailed(errorMessage(error));
      setTries(n => n + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      type="card"
      active={open}
      onClose={close}
      modalCardTitle="Add a deal"
      modalCardFoot={
        <Buttons>
          <Button
            color="primary"
            type="submit"
            form="add-deal"
            isLoading={busy}
          >
            Add the deal
          </Button>
          <Button onClick={close} disabled={busy}>
            Cancel
          </Button>
        </Buttons>
      }
    >
      <form id="add-deal" key={opening} onSubmit={submit} noValidate>
        {(count > 0 || failed) && (
          <ErrorNote tries={tries}>
            {failed ??
              (count === 1
                ? 'One field needs a look before the deal can go on the board.'
                : `${count} fields need a look before the deal can go on the board.`)}
          </ErrorNote>
        )}
        <Input
          label="Company"
          name="company"
          list="company-names"
          autoComplete="off"
          iconLeftName="building"
          color={wrong.company ? 'danger' : undefined}
          aria-invalid={wrong.company ? true : undefined}
          message={wrong.company ?? 'Pick one, or type a new name to add it.'}
          messageColor={wrong.company ? 'danger' : undefined}
        />
        <datalist id="company-names">
          {companies.map(c => (
            <option key={c.id} value={c.name} />
          ))}
        </datalist>
        <Input
          label="Deal name"
          name="name"
          placeholder="Such as: Depot network review"
          color={wrong.name ? 'danger' : undefined}
          aria-invalid={wrong.name ? true : undefined}
          message={wrong.name}
          messageColor="danger"
        />
        <Columns mb="0">
          <Column>
            <Input
              label="Value, in dollars"
              name="value"
              inputMode="numeric"
              iconLeftName="dollar-sign"
              color={wrong.value ? 'danger' : undefined}
              aria-invalid={wrong.value ? true : undefined}
              message={wrong.value}
              messageColor="danger"
            />
          </Column>
          <Column>
            <DayInput
              label="Expected close"
              name="close"
              from={TODAY}
              start={addDays(TODAY, 60)}
              color={wrong.close ? 'danger' : undefined}
              message={wrong.close}
            />
          </Column>
        </Columns>
        <Columns mb="0">
          <Column>
            <Select
              label="Stage"
              name="stage"
              isFullwidth
              defaultValue="Discovery"
            >
              {STAGES.filter(stage => stage !== 'Signed').map(stage => (
                <option key={stage}>{stage}</option>
              ))}
            </Select>
          </Column>
          <Column>
            <Select label="Owner" name="owner" isFullwidth defaultValue="me">
              {(Object.keys(TEAM) as PersonId[]).map(id => (
                <option key={id} value={id}>
                  {person(id)}
                </option>
              ))}
            </Select>
          </Column>
          <Column>
            <Select label="Service" name="service" isFullwidth>
              {SERVICES.map(service => (
                <option key={service}>{service}</option>
              ))}
            </Select>
          </Column>
        </Columns>
      </form>
    </Modal>
  );
}
