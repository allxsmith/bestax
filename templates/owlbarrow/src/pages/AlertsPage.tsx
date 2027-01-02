import { Link } from 'react-router';
import { Box, Button, Container, Title } from '@allxsmith/bestax-bulma';
import { SeverityMark } from '../composites/Severity';
import { useTitle } from '../composites/hooks';
import { useWatching } from '../composites/watching';
import { alertsInWords, names, silentAt } from '../data/day';
import { holderOf, isFree, stateOf, when } from '../data/write';

/** Every alert of the last day, newest first. */
export function AlertsPage() {
  useTitle('Alerts');
  const { alerts, days, takeAlert } = useWatching();
  const newest = [...alerts].sort(
    (a, b) => b.time.getTime() - a.time.getTime()
  );
  return (
    <Container className="page-width page-top">
      <Title as="h1" mb="5">
        {alertsInWords(alerts.length, alerts.filter(isFree).length)}
      </Title>
      <ul className="stacked" aria-label="Alerts">
        {newest.map(alert => {
          const silent = silentAt(days, alert);
          const isMine = alert.who === 'me';
          return (
            <li key={alert.id}>
              <Box className="alert-card">
                <div className="alert-when is-quiet">
                  <span>{when(alert.time)}</span>
                  <SeverityMark severity={alert.severity} />
                </div>
                <div>
                  <h2>
                    <Link to={`/alerts/${alert.id}`}>{alert.title}</Link>
                  </h2>
                  <p className="is-quiet">{alert.ended ?? alert.seen}</p>
                  {silent.length > 0 && (
                    <p className="night-tag">
                      {names(silent.map(day => day.name))}: silent at the time
                    </p>
                  )}
                </div>
                <div>
                  <strong>{stateOf(alert)}</strong>
                  <p className="is-quiet">{holderOf(alert)}</p>
                </div>
                {alert.ended === null && (isFree(alert) || isMine) ? (
                  <Button
                    color={isMine ? undefined : 'primary'}
                    onClick={() => takeAlert(alert, !isMine)}
                  >
                    {isMine ? 'Give it back' : 'Take it'}
                    <span className="is-sr-only">: {alert.title}</span>
                  </Button>
                ) : (
                  <Button as={Link} to={`/alerts/${alert.id}`}>
                    Open
                    <span className="is-sr-only">: {alert.title}</span>
                  </Button>
                )}
              </Box>
            </li>
          );
        })}
      </ul>
    </Container>
  );
}
