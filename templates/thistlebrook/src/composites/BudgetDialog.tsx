// A category's monthly limit: set, changed, or taken away.
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button, Paragraph, Select } from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import {
  Callout,
  dollars,
  typedAmount,
  useChange,
} from '../blocks/fintech-kit';
import { bankApi, type BudgetsData, type CategoryId } from '../api';
import { AmountField } from './AmountField';

const MOST = 100000;

export function BudgetDialog({
  data,
  id,
  onClose,
  onSaved,
}: {
  data: BudgetsData;
  /** The budget to change, or nothing to add one. */
  id?: CategoryId;
  onClose: () => void;
  onSaved: (said: string) => void;
}) {
  const { error, busy, run } = useChange();
  const budget = data.budgets.find(one => one.id === id);
  const [picked, setPicked] = useState(id ?? data.free[0]?.id);
  const [text, setText] = useState(budget ? String(budget.limit) : '');
  const [tried, setTried] = useState(false);
  const category = budget ?? data.free.find(one => one.id === picked);
  if (!category) return null;
  const limit = typedAmount(text);
  const problem =
    Number.isInteger(limit) && limit >= 1 && limit <= MOST
      ? undefined
      : limit > MOST
        ? `Give a limit of ${dollars(MOST)} or less.`
        : 'Give a limit in whole dollars, such as 150.';
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (problem) {
      document.getElementById('budget-limit')?.focus();
      return;
    }
    if (await run(() => bankApi.setBudget({ id: category.id, limit }))) {
      onSaved(`${category.name} has ${dollars(limit)} a month.`);
    }
  };
  const remove = async () => {
    if (await run(() => bankApi.removeBudget(category.id))) {
      onSaved(`${category.name} has no budget now.`);
    }
  };
  return (
    <AccountDialog
      icon={budget ? budget.icon : 'plus'}
      title={budget ? `${budget.name} budget` : 'Add a budget'}
      onClose={busy ? undefined : onClose}
      footer={
        <>
          {budget && (
            <Button
              color="danger"
              isOutlined
              disabled={busy}
              onClick={() => void remove()}
            >
              Remove
            </Button>
          )}
          <DialogActions onCancel={busy ? undefined : onClose}>
            <Button
              type="submit"
              form="budget"
              color="primary"
              isLoading={busy}
            >
              Save
            </Button>
          </DialogActions>
        </>
      }
    >
      <form id="budget" noValidate onSubmit={event => void save(event)}>
        {error && <Callout color="danger" title={error} role="alert" />}
        {!budget && (
          <Select
            id="budget-category"
            label="What it's for"
            isExpanded
            isFullwidth
            value={picked}
            onChange={event => setPicked(event.target.value as CategoryId)}
          >
            {data.free.map(({ id: one, name }) => (
              <option key={one} value={one}>
                {name}
              </option>
            ))}
          </Select>
        )}
        <AmountField
          placeholder="0"
          id="budget-limit"
          label="Limit a month"
          value={text}
          onChange={setText}
          hint={`You spent ${dollars(category.usual)} a month on it, July to November.`}
          problem={tried ? problem : undefined}
        />
        <Paragraph textSize="7" textColor="grey" mt="4">
          {data.alert.on
            ? `We tell you once ${data.alert.at}% of it is gone. `
            : "The alert for a budget that's nearly gone is off. "}
          <Link to="/app/alerts">Change that in Alerts</Link>
        </Paragraph>
      </form>
    </AccountDialog>
  );
}
