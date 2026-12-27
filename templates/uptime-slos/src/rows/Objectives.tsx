import { Span } from '@allxsmith/bestax-bulma';
import { firingIn } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { BudgetBody } from '../composites/BudgetBody.tsx';
import { budgetOf } from '../data/uptime.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useUptime } from '../useUptime.tsx';

export function Objectives({ id }: { id: RowId }) {
  const { shown, rules, at } = useUptime();
  const budgets = shown.objectives.map(objective =>
    budgetOf(shown, objective, at)
  );
  const spent = budgets.filter(({ isOver }) => isOver).length;
  return (
    <DashRow
      {...rowProps(id, shown)}
      firing={firingIn(rules, id)}
      summary={
        <Span>{spent === 0 ? 'No budget spent' : `${spent} overspent`}</Span>
      }
    >
      {/* A layout is saved for a line's own panels, so each team's has its own id. */}
      <DashLine id={`objectives-${shown.team ?? 'all'}`.toLowerCase()}>
        {budgets.map(budget => {
          const { objective, kept, isOver, percent } = budget;
          const state = rules.find(rule => rule.id === objective.id)?.state;
          return (
            <DashPanel
              key={objective.id}
              id={objective.id}
              title={objective.name}
              info={`Measured on ${shown.checks.find(check => check.id === objective.check)?.target}.`}
              status={
                state === 'firing' || state === 'pending' ? state : undefined
              }
              data={{
                columns: [
                  { key: 'figure', label: 'Figure' },
                  { key: 'value', label: 'Value' },
                ],
                rows: [
                  { figure: 'Objective (%)', value: objective.goal },
                  { figure: `Last ${shown.days} days (%)`, value: kept },
                  {
                    figure: 'Budget left (%)',
                    value: isOver ? -percent : percent,
                  },
                  { figure: 'Minutes allowed', value: budget.allowed },
                  {
                    figure: 'Minutes spent in incidents',
                    value: budget.inIncidents,
                  },
                  {
                    figure: 'Minutes spent outside them',
                    value: budget.outside,
                  },
                ],
              }}
            >
              <BudgetBody budget={budget} days={shown.days} />
            </DashPanel>
          );
        })}
      </DashLine>
    </DashRow>
  );
}
