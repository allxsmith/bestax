import { Fragment, useId, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Button,
  Buttons,
  Container,
  Icon,
  Input,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { due, finding, md, s, words } from '../blocks/skelderby-world';
import { Owl } from '../composites/Mark';
import { Panel } from '../composites/Panel';
import { SeverityMark } from '../composites/Severity';
import { useTitle } from '../composites/hooks';
import { useWatching } from '../composites/watching';
import {
  clock,
  silentAt,
  type SourceDay,
  since,
  type Silence,
} from '../data/day';
import type { Alert } from '../data/store';
import { holderOf, when } from '../data/write';
import { NotFound } from './NotFound';

export function AlertPage() {
  const { id } = useParams();
  const { alerts } = useWatching();
  const alert = alerts.find(one => one.id === id);
  return alert ? <One key={alert.id} alert={alert} /> : <NotFound />;
}

function One({ alert }: { alert: Alert }) {
  useTitle(`${alert.id}, ${alert.title}`);
  const { days, takeAlert, closeAlert } = useWatching();
  const [isClosing, setClosing] = useState(false);
  const headId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const isMine = alert.who === 'me';
  const source = days.find(day => day.id === alert.source);
  const fix = alert.finding && finding(alert.finding.id);

  return (
    <Container className="page-width">
      <Link to="/alerts" className="back">
        <Icon name="arrow-left" size="small" />
        Alerts
      </Link>
      <Paragraph className="is-quiet facts-line" mb="3">
        <strong>{alert.id}</strong>
        <SeverityMark severity={alert.severity} />
        {source && <Link to={`/sources/${source.id}`}>{source.name}</Link>}
        <span>{when(alert.time)}</span>
      </Paragraph>
      <div className="alert-head">
        <div>
          <Title as="h1" id={headId} tabIndex={-1} mb="3">
            {alert.title}
          </Title>
          <Paragraph className="is-quiet page-lead">
            {alert.ended === null
              ? `${alert.seen} ${holderOf(alert)}.`
              : `Closed. ${alert.ended}`}
          </Paragraph>
        </div>
        {!isClosing && (
          <Buttons mb="0">
            {alert.ended === null ? (
              <>
                <Button
                  color={isMine ? undefined : 'primary'}
                  onClick={() => takeAlert(alert, !isMine)}
                >
                  {isMine ? 'Give it back' : 'Take it'}
                </Button>
                <Button ref={closeRef} onClick={() => setClosing(true)}>
                  Close it
                </Button>
              </>
            ) : (
              <Button
                onClick={() => {
                  closeAlert(alert, null);
                  document.getElementById(headId)?.focus();
                }}
              >
                Open it again
              </Button>
            )}
          </Buttons>
        )}
      </div>
      {isClosing && (
        <Closing
          onClose={ended => {
            closeAlert(alert, ended);
            setClosing(false);
            document.getElementById(headId)?.focus();
          }}
          onCancel={() => {
            setClosing(false);
            // Its button is back a frame later.
            requestAnimationFrame(() => closeRef.current?.focus());
          }}
        />
      )}
      <div className="pair is-wide-first is-even-top">
        <Said alert={alert} />
        <div className="stacked">
          <Panel title="What would settle it">
            <ul className="lines">
              {alert.settles.map(({ name, text }) => (
                <li key={name}>
                  <strong>{name}</strong>
                  <span className="is-quiet is-under">{text}</span>
                </li>
              ))}
            </ul>
          </Panel>
          {alert.finding && fix && (
            <Panel title="Also true of this service">
              <Paragraph>
                {alert.finding.text} That’s{' '}
                <span className="is-whole">{fix.id}</span>, due {md(due(fix))}.
              </Paragraph>
            </Panel>
          )}
        </div>
      </div>
    </Container>
  );
}

/** How it ended, which the alert is closed with. */
function Closing({
  onClose,
  onCancel,
}: {
  onClose: (ended: string) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [ended, setEnded] = useState('');
  const [isEmpty, setEmpty] = useState(false);
  return (
    <form
      className="closing"
      onSubmit={event => {
        event.preventDefault();
        if (ended.trim()) onClose(ended.trim());
        else {
          setEmpty(true);
          document.getElementById(id)?.focus();
        }
      }}
    >
      <Input
        id={id}
        label="How did it end?"
        autoFocus
        maxLength={120}
        value={ended}
        color={isEmpty ? 'danger' : undefined}
        message={isEmpty ? 'Say how it ended, in a few words.' : undefined}
        onChange={event => {
          setEnded(event.target.value);
          setEmpty(false);
        }}
      />
      <Buttons mb="0">
        <Button type="submit" color="primary">
          Close it
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </Buttons>
    </form>
  );
}

/** The lines around it, with a hole where a source had gone silent. */
function Said({ alert }: { alert: Alert }) {
  const { days } = useWatching();
  const silent = silentAt(days, alert);
  const count = new Set(alert.lines.map(line => line.source)).size;
  const nameOf = (id: string) => days.find(day => day.id === id)?.name ?? id;
  // Where each silence goes: before the first line that came after it began.
  const holes = silent.map(day => {
    const silence = day.silences.find(
      one => one.start <= alert.time && alert.time < one.end
    )!;
    const at = alert.lines.findIndex(line => line.time >= silence.start);
    return { day, silence, at: at < 0 ? alert.lines.length : at };
  });
  const holesAt = (at: number) =>
    holes
      .filter(hole => hole.at === at)
      .map(hole => (
        <Hole key={hole.day.id} day={hole.day} silence={hole.silence} />
      ));
  return (
    <Panel
      title="What the logs say"
      lead={`${words(count)} ${s(count, 'source')}, in the order it happened.`}
    >
      <ol className="lines">
        {alert.lines.map((line, at) => (
          <Fragment key={`${line.time.getTime()} ${line.text}`}>
            {holesAt(at)}
            <li className="log-line">
              <span className="is-quiet">{clock(line.time)}</span>
              <strong>{nameOf(line.source)}</strong>
              <span>{line.text}</span>
            </li>
          </Fragment>
        ))}
        {holesAt(alert.lines.length)}
      </ol>
    </Panel>
  );
}

const Hole = ({ day, silence }: { day: SourceDay; silence: Silence }) => (
  <li className="hole">
    <Owl size={44} />
    <div>
      <strong>
        Nothing from {day.called}{' '}
        {silence.isOver ? `until ${clock(silence.end)}` : 'after this'}
      </strong>
      <p>
        {day.tells ?? 'What it would have said'} isn’t known from{' '}
        {since(silence)} {silence.isOver ? `to ${clock(silence.end)}` : 'on'}.
      </p>
    </div>
  </li>
);
