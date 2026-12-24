// The admin's two customer forms, each in a modal card: adding a workspace,
// and moving the selected ones to another plan.
import { useState, type FormEvent } from 'react';
import {
  Button,
  Buttons,
  Input,
  Modal,
  RadioCard,
  Radios,
  Select,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { adminApi, money, type Plan } from '../api';
import { PLAN_PRICE, PLANS, SEAT_LIMIT } from '../data/seed';
import { errorMessage } from '../blocks/auth-kit';

export function AddCustomer({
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
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await adminApi.addCustomer({
        name: String(form.get('name')),
        owner: String(form.get('owner')),
        email: String(form.get('email')),
        plan: String(form.get('plan')) as Plan,
      });
      onAdded();
      onClose();
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      type="card"
      active={open}
      onClose={onClose}
      modalCardTitle="Add a customer"
      modalCardFoot={
        <Buttons>
          <Button
            color="primary"
            type="submit"
            form="add-customer"
            isLoading={busy}
          >
            Add the workspace
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Buttons>
      }
    >
      <form id="add-customer" key={opening} onSubmit={submit}>
        {error && (
          <PaleNotice color="danger" role="alert">
            {error}
          </PaleNotice>
        )}
        <Input
          label="Workspace name"
          name="name"
          required
          iconLeftName="building"
        />
        <Input label="Owner" name="owner" required iconLeftName="user" />
        <Input
          label="Owner's email"
          name="email"
          type="email"
          required
          iconLeftName="envelope"
        />
        <Select label="Plan" name="plan" defaultValue="Starter">
          {PLANS.map(plan => (
            <option key={plan} value={plan}>
              {plan}
            </option>
          ))}
        </Select>
      </form>
    </Modal>
  );
}

export function PlanPicker({
  ids,
  current = 'Team',
  onClose,
  onChanged,
}: {
  ids: string[] | null;
  /** The plan picked when it opens: the workspace's own, for one. */
  current?: Plan;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [plan, setPlan] = useState<Plan>(current);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Each opening starts from `current`, not the last pick. Callers build
  // `ids` afresh each render, so this follows whether it's open, not `ids`.
  const open = ids !== null;
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPlan(current);
      setProblem(null);
    }
  }
  const apply = async () => {
    if (!ids) return;
    setBusy(true);
    try {
      await adminApi.changePlan(ids, plan);
      onChanged();
      onClose();
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      type="card"
      active={open}
      onClose={onClose}
      modalCardTitle={
        ids?.length === 1
          ? 'Change the plan'
          : `Change the plan of ${ids?.length ?? 0} workspaces`
      }
      modalCardFoot={
        <Buttons>
          <Button color="primary" onClick={apply} isLoading={busy}>
            Move to {plan}
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Buttons>
      }
    >
      {problem && (
        <PaleNotice color="danger" role="alert">
          {problem}
        </PaleNotice>
      )}
      <Radios
        label="Plan"
        value={plan}
        onChange={value => setPlan(value as Plan)}
      >
        {PLANS.map(p => (
          <RadioCard
            key={p}
            value={p}
            title={p}
            description={
              PLAN_PRICE[p]
                ? `${money(PLAN_PRICE[p])} a month, up to ${SEAT_LIMIT[p]} seats`
                : `No charge, up to ${SEAT_LIMIT[p]} seats`
            }
          />
        ))}
      </Radios>
    </Modal>
  );
}
