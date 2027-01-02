import type { ReactNode } from 'react';
import {
  Box,
  DescriptionList,
  Icon,
  ListItem,
  Paragraph,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import type { Check } from '../wallet/types.ts';

export interface SlipRow {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}

/**
 * The slip: what will happen, in the same lines for a payment and for a site's
 * request, over the buttons that say yes or no to it.
 */
export function Slip({
  label,
  rows,
  checks = [],
  problem,
  children,
  isTight = false,
  isWaiting = false,
}: {
  /** What the slip is for, to a screen reader. */
  label: string;
  rows: SlipRow[];
  checks?: Check[];
  /** What went wrong when it was pressed. */
  problem?: string;
  /** Its buttons. */
  children?: ReactNode;
  isTight?: boolean;
  /** Being worked out again, so these lines are from before. */
  isWaiting?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={isWaiting || undefined}
      className={isTight ? 'slip is-tight' : 'slip'}
    >
      <Box>
        <DescriptionList orientation="vertical">
          {rows.map(({ label, value, note }) => (
            <div key={label} className="slip-row">
              <DescriptionList.Label>{label}</DescriptionList.Label>
              <DescriptionList.Value>{value}</DescriptionList.Value>
              {note && (
                <DescriptionList.Value className="slip-note">
                  {note}
                </DescriptionList.Value>
              )}
            </div>
          ))}
        </DescriptionList>
        {checks.length > 0 && (
          <UnorderedList className="checks" aria-label="Checks">
            {checks.map(({ ok, words }) => (
              <ListItem key={words} className={ok ? undefined : 'is-wrong'}>
                <Icon
                  name={ok ? 'check' : 'circle-exclamation'}
                  size="small"
                  aria-label={ok ? 'Fine:' : 'Look at this:'}
                />
                <span>{words}</span>
              </ListItem>
            ))}
          </UnorderedList>
        )}
        {problem && (
          <Paragraph role="alert" className="slip-problem">
            {problem}
          </Paragraph>
        )}
        {children && <div className="slip-actions">{children}</div>}
      </Box>
    </div>
  );
}
