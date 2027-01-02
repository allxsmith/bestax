import {
  Button,
  Icon,
  Paragraph,
  Progress,
  Title,
} from '@allxsmith/bestax-bulma';
import { low, md, s, wd } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { Whole } from '../composites/Whole.tsx';
import { listed, lower, without } from '../composites/words.ts';
import { useLatchround } from '../latchround.tsx';
import { gain, reached, stops, total } from '../reach.ts';

/** Every scan, by how much of the site it got to, and the next one. */
export function Scans() {
  useTitle('Scans');
  const { rooms, keys, scans, lastNight, next, ask } = useLatchround();
  const all = total(rooms);
  const counts = scans.map(scan => reached(rooms, scan.keys));
  const most = Math.max(...counts);
  const best = scans[counts.indexOf(most)]!;
  const lost = keys.filter(
    ({ id }) => best.keys.includes(id) && !lastNight.keys.includes(id)
  );
  const stopped = stops(rooms, keys, lastNight.keys);
  const help = stopped
    .map(({ key }) => ({ key, more: gain(rooms, key, lastNight.keys) }))
    .toSorted((one, two) => two.more - one.more)[0];
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {most < all
          ? `No scan has ever reached all ${all}`
          : `${md(best.on)} reached all ${all}`}
      </Title>
      <Paragraph className="lead is-quiet" mb="0">
        <Whole>
          {`${md(best.on)} got the furthest.${lost.length ? ` Last night went without ${listed(lost.map(({ give }) => lower(give)))}, and the scan still said it finished.` : ''}`}
        </Whole>
      </Paragraph>
      <ul className="scans">
        {scans.map((scan, at) => (
          <li key={scan.id}>
            <p className="scan-day">
              <strong>
                {wd(scan.on).slice(0, 3)}, {md(scan.on)}
              </strong>
              {scan === lastNight && (
                <span className="is-quiet">Last night</span>
              )}
            </p>
            <div className="scan-bar">
              <Progress value={counts[at]} max={all} aria-hidden="true" />
              <strong>
                {counts[at]} of {all}
              </strong>
            </div>
            <div>
              <strong>
                {without(stops(rooms, keys, scan.keys).map(({ key }) => key)) ||
                  'Nothing stopped it'}
              </strong>
              {scan.note && <p className="is-quiet">{scan.note}</p>}
            </div>
          </li>
        ))}
      </ul>
      <ul className="key" aria-label="What the bars mean">
        <li>
          <span className="key-room is-lit" />
          Pages reached
        </li>
        <li>
          <span className="key-room hatched" />
          Not reached
        </li>
      </ul>
      <section className="tonight">
        <div>
          <Title as="h2" className="heading-2">
            {next.isAsked ? 'A scan is asked for' : `Tonight, ${next.starts}`}
          </Title>
          <p className="lead">
            <Whole>
              {[
                next.isAsked && 'It starts as soon as the scanner is free.',
                stopped.length
                  ? `As things stand it will stop in the same ${stopped.length === 1 ? 'place' : `${low(stopped.length)} places`}.`
                  : 'Nothing we know of should stop it.',
                help?.more &&
                  `Give it ${lower(help.key.give)} first and it gets ${help.more} ${s(help.more, 'page')} further.`,
              ]
                .filter(Boolean)
                .join(' ')}
            </Whole>
          </p>
        </div>
        <Button color="dark" onClick={() => void ask(!next.isAsked)}>
          <Icon name={next.isAsked ? 'xmark' : 'play'} size="small" />
          <span>{next.isAsked ? 'Call it off' : 'Scan now'}</span>
        </Button>
      </section>
    </div>
  );
}
