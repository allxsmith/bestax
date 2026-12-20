// The tags the admin marks its records with: a workspace's status, its plan,
// and an invoice's state. Each is a bestax Tag on a soft shade of its color,
// with the text in the bold shade, which read in light and dark mode alike.
import { Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import type { Invoice, Plan, Status, Tone } from '../api';

function SoftTag({
  tone,
  icon,
  children,
}: {
  tone?: Tone;
  icon?: string;
  children: string;
}) {
  return (
    <Tag isRounded backgroundColor={tone} backgroundColorShade={tone && 'soft'}>
      {icon && (
        <Icon
          name={icon}
          size="small"
          textColor={tone}
          colorShade={tone && 'bold'}
        />
      )}
      <Span textColor={tone} colorShade={tone && 'bold'}>
        {children}
      </Span>
    </Tag>
  );
}

const STATUS: Record<Status, { tone?: Tone; icon: string }> = {
  Active: { tone: 'success', icon: 'circle-check' },
  Trial: { tone: 'info', icon: 'hourglass-half' },
  'Past due': { tone: 'warning', icon: 'triangle-exclamation' },
  Churned: { icon: 'circle-xmark' },
};

export function StatusTag({ status }: { status: Status }) {
  return (
    <SoftTag tone={STATUS[status].tone} icon={STATUS[status].icon}>
      {status}
    </SoftTag>
  );
}

const PLAN: Record<Plan, Tone | undefined> = {
  Free: undefined,
  Starter: 'info',
  Team: 'link',
  Business: 'primary',
};

export function PlanTag({ plan }: { plan: Plan }) {
  if (plan === 'Business') return <Tag color="primary">{plan}</Tag>;
  const tone = PLAN[plan];
  return (
    <Tag backgroundColor={tone} backgroundColorShade={tone && 'soft'}>
      <Span textColor={tone} colorShade={tone && 'bold'}>
        {plan}
      </Span>
    </Tag>
  );
}

const INVOICE: Record<Invoice['status'], { tone?: Tone; icon: string }> = {
  Paid: { tone: 'success', icon: 'circle-check' },
  Open: { tone: 'warning', icon: 'clock' },
  Refunded: { icon: 'rotate-left' },
};

export function InvoiceTag({ status }: { status: Invoice['status'] }) {
  return (
    <SoftTag tone={INVOICE[status].tone} icon={INVOICE[status].icon}>
      {status}
    </SoftTag>
  );
}
