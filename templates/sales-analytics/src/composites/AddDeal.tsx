// Adding a deal, in a modal card: who it's with, what it's for, who owns
// it, its stage, its amount and when it should close.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Input,
  Modal,
  Notification,
  Select,
} from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { OPEN_STAGES, REPS, TODAY, addDays } from '../data/seed';
import { salesApi, type Stage } from '../api';

const PRODUCTS = [
  'Growth plan',
  'Scale plan',
  'Enterprise plan',
  'Invoicing',
  'Terminals',
  'Payroll add-on',
];

export function AddDeal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  // The modal stays mounted while it's closed, so each opening starts a
  // fresh form, with no last entry and no last error.
  const [opening, setOpening] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOpening(n => n + 1);
      setError(undefined);
    }
  }
  // Which opening is showing, read when a request answers: one sent from a
  // form since cancelled leaves the form opened after it alone.
  const openingRef = useRef(opening);
  useEffect(() => {
    openingRef.current = opening;
  }, [opening]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const sentFrom = opening;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await salesApi.addDeal({
        company: String(form.get('company')),
        product: String(form.get('product')),
        owner: String(form.get('owner')),
        stage: String(form.get('stage')) as Stage,
        amount: Number(form.get('amount')),
        close: String(form.get('close')),
      });
      onAdded();
      if (openingRef.current === sentFrom) onClose();
    } catch (problem) {
      if (openingRef.current === sentFrom) setError(errorMessage(problem));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      type="card"
      active={open}
      onClose={onClose}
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
          <Button onClick={onClose}>Cancel</Button>
        </Buttons>
      }
    >
      <form id="add-deal" key={opening} onSubmit={submit}>
        {error && (
          <Notification color="danger" isLight role="alert">
            {error}
          </Notification>
        )}
        <Input
          label="Company"
          name="company"
          required
          iconLeftName="building"
        />
        <Columns>
          <Column>
            <Select
              label="For"
              name="product"
              isFullwidth
              defaultValue="Growth plan"
            >
              {PRODUCTS.map(product => (
                <option key={product}>{product}</option>
              ))}
            </Select>
          </Column>
          <Column>
            <Select
              label="Owner"
              name="owner"
              isFullwidth
              defaultValue={REPS[0].id}
            >
              {REPS.map(rep => (
                <option key={rep.id} value={rep.id}>
                  {rep.name}
                </option>
              ))}
            </Select>
          </Column>
        </Columns>
        <Columns>
          <Column>
            <Select
              label="Stage"
              name="stage"
              isFullwidth
              defaultValue="Qualified"
            >
              {OPEN_STAGES.map(stage => (
                <option key={stage}>{stage}</option>
              ))}
            </Select>
          </Column>
          <Column>
            <Input
              label="Amount, in dollars"
              name="amount"
              type="number"
              min={500}
              step={500}
              required
              iconLeftName="dollar-sign"
            />
          </Column>
          <Column>
            <Input
              label="Expected to close"
              name="close"
              type="date"
              min={TODAY}
              defaultValue={addDays(TODAY, 30)}
              required
            />
          </Column>
        </Columns>
      </form>
    </Modal>
  );
}
