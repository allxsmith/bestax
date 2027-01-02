import { Link } from 'react-router';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { s } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { useLatchround } from '../latchround.tsx';
import { behind, reached, stops, total } from '../reach.ts';

/** Every page last night's scan missed, by what kept it out. */
export function Missed() {
  useTitle('Never reached');
  const { rooms, keys, findings, lastNight } = useLatchround();
  const missed = total(rooms) - reached(rooms, lastNight.keys);
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {missed
          ? `${missed} ${s(missed, 'page')} nobody looked at`
          : 'Every page we know of was looked at'}
      </Title>
      <Paragraph className="lead is-quiet" mb="0">
        {missed > 0 && 'By what kept the scan out. '}A page that isn’t on the
        plan at all can’t be listed here, so ask each team what’s missing.
      </Paragraph>
      <div className="missed">
        {stops(rooms, keys, lastNight.keys).map(({ key, count }) => (
          <section key={key.id} className="part">
            <div className="part-head">
              <Title as="h2" className="heading-2">
                {key.missing}
              </Title>
              <strong>
                {count} {s(count, 'page')}
              </strong>
            </div>
            <ul className="cards">
              {behind(rooms, key).map(room => (
                <li key={room.id} className="room-card">
                  <div className="hatched">
                    <Title as="h3" className="on-hatch room-name">
                      {room.name}
                    </Title>
                  </div>
                  <ul className="addresses">
                    {room.pages.map(({ address }) => (
                      <li key={address}>
                        {address}
                        {findings
                          .filter(
                            one => one.room === room.id && one.page === address
                          )
                          .map(({ id, title }) => (
                            <Link
                              key={id}
                              to={`/findings/${id}`}
                              className="is-rust in-text"
                              aria-label={`${id}, ${title}, not looked at`}
                            >
                              {id}?
                            </Link>
                          ))}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
