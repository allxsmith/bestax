import { Icon } from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import type { InvoiceState } from '../reading';

const LOOKS: Record<InvoiceState, [name: string, icon: string]> = {
  late: ['Late', 'triangle-exclamation'],
  seen: ['Seen', 'eye'],
  sent: ['Sent', 'paper-plane'],
  paid: ['Paid', 'check'],
  draft: ['Draft', 'file-lines'],
};

/** Where an invoice is, in a word. */
export const StateTag = ({ state }: { state: InvoiceState }) => {
  const [name, icon] = LOOKS[state];
  return (
    <PaleTag className={`state is-${state}`}>
      <Icon name={icon} size="small" />
      <span>{name}</span>
    </PaleTag>
  );
};
