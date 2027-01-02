import { Title } from '@allxsmith/bestax-bulma';
import { Dial, stationName } from '../composites/Dial';
import { Keys } from '../composites/Keys';
import { PageHead } from '../composites/PageHead';
import { Ticket } from '../composites/Ticket';
import { useTicket } from '../composites/useTicket';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import { clock, countName, jobNote, useLunch } from '../lunch';

/** The till and the kitchen, side by side and in step. */
export function Both() {
  useTitle('Both screens');
  const isWide = useWide(576);
  const { at } = useLunch();
  const ticket = useTicket(at);
  const { tab, room, shown, offer, orders } = ticket;
  const jobs = (shown?.jobs ?? [])
    .filter(({ isDone }) => !isDone)
    .sort((one, other) => one.from - other.from);
  return (
    <div className="page">
      <PageHead
        title="Everything on an order comes up together"
        text="Take it at the till, and the kitchen sees when each thing has to go on."
      />
      <div className="screens">
        <section className="screen" aria-labelledby="till-screen">
          <div className="screen-head">
            <Title as="h2" id="till-screen">
              Till
            </Title>
            <p>
              {offer
                ? `${tab.name}, not sent yet`
                : !shown
                  ? 'Nothing to send'
                  : shown.sentAt === room.now
                    ? `${tab.name}, sent just now`
                    : `${tab.name}, sent at ${clock(shown.sentAt)}`}
            </p>
          </div>
          <div className="screen-till">
            <Keys
              place={tab.place}
              name={tab.name}
              draft={tab.draft}
              left={room.left}
            />
            <Ticket ticket={ticket} isBrief />
          </div>
        </section>
        <section className="screen" aria-labelledby="kitchen-screen">
          <div className="screen-head">
            <Title as="h2" id="kitchen-screen">
              Kitchen
            </Title>
            <p>
              {shown
                ? `${tab.name} is the one outlined`
                : 'Everything on its way'}
            </p>
          </div>
          <Dial
            orders={orders}
            now={room.now}
            picked={shown?.no}
            look={isWide ? 'full' : 'small'}
          />
          {shown && (
            <ul className="goes-on">
              {jobs.map(job => (
                <li key={job.item}>
                  <span>
                    <strong>{countName(job)}</strong>
                    <span>{jobNote(shown, job) || stationName(job)}</span>
                  </span>
                  <strong>
                    {job.isOn ? 'on now' : `on at ${clock(job.from)}`}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
