import { useState } from 'react';
import { z } from 'zod';
import { Input, Switch } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { PageHead, Panel } from '../composites/Panel';
import { useDay } from '../day';
import { useTitle } from '../hooks';
import { limitsOf, spentToday } from '../reading';
import { count, money, moneyShort, readMoney } from '../write';
import { HoldButton } from './Home';

export function HouseRulesPage() {
  useTitle('House rules');
  const { day, send } = useDay();
  const { rules, standby, agents } = day;
  const spent = spentToday(day);
  const form = useForm({
    schema: z.object({
      limit: z
        .string()
        .refine(
          text => readMoney(text) !== null,
          'Type an amount in dollars, like 40'
        )
        .refine(
          text => (readMoney(text) ?? spent + 1) > spent,
          `They’ve spent ${money(spent)} today, so it has to be more than that`
        ),
      twoForBig: z.boolean(),
      tenMinutes: z.boolean(),
      newAgentsAsk: z.boolean(),
    }),
    defaultValues: { ...rules, limit: moneyShort(rules.limit) },
  });
  const { isDirty, isSubmitting } = form.formState;
  const [isSaved, setIsSaved] = useState(false);
  const all = count(agents.length);
  const second = standby[0]?.name ?? 'someone else';
  return (
    <>
      <PageHead
        title="House rules"
        lead="These hold for every agent, whatever its own levers say."
      />
      <div className="split is-rules">
        <Panel title="Limits">
          <Form
            form={form}
            onSubmit={async values => {
              const went = await send(
                to =>
                  to.saveRules({ ...values, limit: readMoney(values.limit)! }),
                'The house rules are saved.'
              );
              if (!went) return;
              form.reset(values);
              setIsSaved(true);
            }}
          >
            <div className="rules">
              <div className="rule is-typed">
                <Input
                  bind={form.field('limit')}
                  label="Most they can cost a day"
                  inputMode="decimal"
                  autoComplete="off"
                  message={`The ${all} agents’ own limits come to ${moneyShort(limitsOf(day))}. At this figure they all stop and ask.`}
                />
              </div>
              <div className="rule">
                <Switch
                  bind={form.field('twoForBig')}
                  color="primary"
                  message={`Anything over $5,000 needs a yes from you and from ${second}`}
                >
                  Two people for big payments
                </Switch>
              </div>
              <div className="rule">
                <Switch
                  bind={form.field('tenMinutes')}
                  color="primary"
                  message="Money and mail wait ten minutes after a yes before they go"
                >
                  Ten minutes to change your mind
                </Switch>
              </div>
              <div className="rule">
                <Switch
                  bind={form.field('newAgentsAsk')}
                  color="primary"
                  message="For their first 20 runs, whatever their levers say"
                >
                  New agents ask about everything
                </Switch>
              </div>
            </div>
            <div className="save-row">
              <p className="is-quiet">
                {isDirty
                  ? 'You have changes to save.'
                  : isSaved
                    ? 'Saved.'
                    : 'Each change goes in the log.'}
              </p>
              <FormSubmit color="primary" size="large" isLoading={isSubmitting}>
                Save the rules
              </FormSubmit>
            </div>
          </Form>
        </Panel>
        <div className="stacked">
          <Panel
            title="When you’re away"
            about="Questions wait for you from 9 to 5, Monday to Friday. Outside that, they go to:"
          >
            <ul className="standby">
              {standby.map(({ name, initials, takes }) => (
                <li key={name}>
                  <span className="initials" aria-hidden="true">
                    {initials}
                  </span>
                  <span>
                    <strong>{name}</strong>
                    <span className="is-quiet">{takes}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel
            className={`hold${day.isHeld ? ' is-held' : ''}`}
            title={day.isHeld ? 'Every agent is held' : 'Hold every agent'}
          >
            <p>
              {day.isHeld
                ? 'Each one stopped after the step it was on. They wait until you let them go on.'
                : 'Each one finishes the step it’s on, then stops. Nothing starts again until you say so.'}
            </p>
            <HoldButton text={`Hold all ${all}`} className="is-fullwidth" />
          </Panel>
        </div>
      </div>
    </>
  );
}
