import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Box, Icon, Title } from '@allxsmith/bestax-bulma';
import type { Entry, Person } from '../office';
import { personOf } from '../reading';
import { useWork } from '../work';
import { firstName, monthDay } from '../write';

/** The mint sky at the top of every page, with its heading. */
export const Sky = ({
  back,
  title,
  lead,
  actions,
  children,
}: {
  back?: { to: string; name: string };
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) => (
  <div className={`sky${children ? ' has-line' : ''}`}>
    {back ? (
      <Link to={back.to} className="sky-back">
        <Icon name="arrow-left" size="small" />
        {back.name}
      </Link>
    ) : null}
    <div className="sky-head">
      <div>
        <Title as="h1" className="head-1">
          {title}
        </Title>
        {lead ? <p className="sky-lead">{lead}</p> : null}
      </div>
      {actions ? <div className="sky-actions">{actions}</div> : null}
    </div>
    {children}
  </div>
);

/** A white card with a heading. */
export const Card = ({
  title,
  note,
  className = '',
  children,
}: {
  title?: ReactNode;
  note?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <Box className={`slab ${className}`}>
    {title ? (
      <Title as="h2" className="head-2">
        {title}
      </Title>
    ) : null}
    {note ? <p className="slab-note is-quiet">{note}</p> : null}
    {children}
  </Box>
);

/** A person's initials on their color. Their name is beside it. */
export const Face = ({
  person,
  size = 38,
}: {
  person: Person;
  size?: number;
}) => (
  <span
    className="face"
    style={{
      width: size,
      height: size,
      background: person.color,
      fontSize: size * 0.38,
    }}
    aria-hidden="true"
  >
    {person.name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')}
  </span>
);

/** Who did what to a record, the newest first. */
export const Story = ({ entries }: { entries: Entry[] }) => {
  const { office } = useWork();
  return (
    <ol className="story">
      {entries.map(({ date, what, who }, index) => (
        <li key={entries.length - index}>
          <time dateTime={date} className="is-quiet">
            {date === office.now.date ? 'Today' : monthDay(date)}
          </time>
          <span>
            {what}
            {who ? (
              <span className="is-quiet">
                , {firstName(personOf(office, who).name)}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ol>
  );
};

/** Names on the left and what they are on the right, with a rule between rows. */
export const Facts = ({
  facts,
  className = '',
}: {
  facts: [name: string, value: ReactNode][];
  className?: string;
}) => (
  <dl className={`facts ${className}`}>
    {facts.map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);
