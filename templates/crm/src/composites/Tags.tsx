// The marks the CRM puts on its records: a stage, a relationship, a service,
// how a company is doing, and who owns what. A tag sits on a soft shade of
// its color with its words in the bold one, which read in light and dark.
import { Avatar, Icon, Span, Tag, Tooltip } from '@allxsmith/bestax-bulma';
import {
  STAGE,
  TEAM,
  type Health,
  type Kind,
  type PersonId,
  type Relationship,
  type Service,
  type Stage,
  type Task,
  type Tone,
} from '../data/seed';
import { useCrm } from './useCrm';

function SoftTag({
  tone,
  icon,
  isRounded = true,
  children,
}: {
  tone?: Tone;
  icon?: string;
  isRounded?: boolean;
  children: string;
}) {
  return (
    <Tag
      isRounded={isRounded}
      backgroundColor={tone}
      backgroundColorShade={tone && 'soft'}
    >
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

export const StageTag = ({ stage, lost }: { stage: Stage; lost?: boolean }) =>
  lost ? (
    <SoftTag tone="danger" icon="circle-xmark">
      Lost
    </SoftTag>
  ) : (
    <SoftTag tone={STAGE[stage].color}>{stage}</SoftTag>
  );

const RELATIONSHIP: Record<Relationship, Tone | undefined> = {
  Client: 'success',
  Prospect: 'link',
  Lead: undefined,
};
export const RelationshipTag = ({ is }: { is: Relationship }) => (
  <SoftTag tone={RELATIONSHIP[is]}>{is}</SoftTag>
);

const SERVICE: Record<Service, Tone> = {
  Strategy: 'link',
  Operations: 'primary',
  Technology: 'info',
  People: 'success',
};
export const ServiceTag = ({ service }: { service: Service }) => (
  <SoftTag tone={SERVICE[service]} isRounded={false}>
    {service}
  </SoftTag>
);

const HEALTH: Record<Health, { tone: Tone; icon?: string }> = {
  Strong: { tone: 'success', icon: 'arrow-trend-up' },
  Steady: { tone: 'link' },
  'At risk': { tone: 'warning', icon: 'triangle-exclamation' },
  New: { tone: 'info' },
};
export const HealthTag = ({ health }: { health: Health }) => (
  <SoftTag {...HEALTH[health]}>{health}</SoftTag>
);

/** Whoever owns a record, as initials with their name on hover and focus. */
export function Owner({ id, size = 24 }: { id: PersonId; size?: number }) {
  const { person } = useCrm();
  const name = person(id);
  return (
    <Tooltip content={name} position="left">
      <Avatar name={name} size={size} color={TEAM[id].color} />
    </Tooltip>
  );
}

/** An address that breaks after its @ rather than wherever the line ends. */
export function Email({ address }: { address: string }) {
  const [name, host] = address.split('@');
  return (
    <>
      {name}@<wbr />
      {host}
    </>
  );
}

export const KIND: Record<
  Kind | Task['kind'],
  { icon: string; color: Tone; label: string }
> = {
  call: { icon: 'phone', color: 'warning', label: 'Call' },
  email: { icon: 'envelope', color: 'link', label: 'Email' },
  meeting: { icon: 'users', color: 'success', label: 'Meeting' },
  note: { icon: 'note-sticky', color: 'primary', label: 'Note' },
  work: { icon: 'list-check', color: 'info', label: 'Task' },
};
