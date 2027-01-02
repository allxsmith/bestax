import {
  useEffect,
  useRef,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import {
  Button,
  Icon,
  IconButton,
  Paragraph,
  Radio,
  Radios,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { EDITIONS, NOW } from '../data/front';
import { clock } from '../data/paper';
import { sayIt, useSaid } from './hooks';

const minutes = (time: string) => {
  const [hours = 0, rest = 0] = time.split(':').map(Number);
  return hours * 60 + rest;
};
const FIRST = minutes(EDITIONS[0]!.time);
const LAST = minutes(EDITIONS[NOW]!.time);
/** How far along the line each hour is, from 0 to 1. */
const PLACES = EDITIONS.map(
  edition => (minutes(edition.time) - FIRST) / (LAST - FIRST)
);

const placed = (at: number) => ({ '--at': PLACES[at] }) as CSSProperties;

/**
 * The day so far: a line through the hours the front page can be read at,
 * which slides it back to how it stood. The hours are radio buttons, so the
 * arrow keys go along them and each is read out with its news; a pointer can
 * press one or slide along the line.
 *
 * At an old hour the line over it stays at the top of the window as the page
 * scrolls, so an old front page never passes for today's.
 */
export function DayLine({
  at,
  onChange,
}: {
  at: number;
  onChange: (at: number) => void;
}) {
  const lineRef = useRef<HTMLDivElement>(null);
  const edition = EDITIONS[at]!;
  const isNow = at === NOW;
  const time = clock(edition.time);
  const said = useSaid(
    isNow
      ? 'The front page as it is now.'
      : `The front page as it stood at ${time}. It has changed since.`
  );

  // Going back to now takes its button away, so the keyboard goes to the hour.
  const wasNowRef = useRef(isNow);
  useEffect(() => {
    if (isNow && !wasNowRef.current)
      focusIfLost(
        lineRef.current?.querySelector<HTMLInputElement>('input:checked')
      );
    wasNowRef.current = isNow;
  }, [isNow]);

  // Letting go over the label a slide began on is a press of it too, which
  // would take the page back to where the slide started.
  const slidRef = useRef(false);

  const slide = (event: PointerEvent<HTMLDivElement>) => {
    if (!(event.buttons & 1) || !lineRef.current) return;
    const { left, width } = lineRef.current.getBoundingClientRect();
    const along = (event.clientX - left) / width;
    const nearest = PLACES.reduce(
      (best, place, index) =>
        Math.abs(place - along) < Math.abs(PLACES[best]! - along)
          ? index
          : best,
      0
    );
    if (nearest === at) return;
    slidRef.current = true;
    onChange(nearest);
  };

  const step = (by: -1 | 1, name: string) => {
    const next = at + by;
    const isThere = next >= 0 && next <= NOW;
    return (
      <IconButton
        icon={<Icon name={by < 0 ? 'chevron-left' : 'chevron-right'} />}
        aria-label={name}
        aria-disabled={isThere ? undefined : true}
        onClick={() => {
          if (isThere) onChange(next);
        }}
      />
    );
  };

  return (
    <>
      <div className={`day-head ${isNow ? '' : 'is-past'}`}>
        <div className="page-width day-head-row">
          <div>
            <Title as="h2" className="day-title" id="day-title" mb="0">
              {isNow ? 'The day so far' : `The front page at ${time}`}
            </Title>
            <Paragraph className="day-note">
              {isNow
                ? 'Slide back to read the front page as it stood.'
                : 'This is how the page stood then. Some of it has changed since.'}
            </Paragraph>
          </div>
          {isNow ? (
            <Paragraph className="is-quiet day-updated">
              Updated {time}
            </Paragraph>
          ) : (
            <Button className="link-button" onClick={() => onChange(NOW)}>
              Back to now
            </Button>
          )}
        </div>
      </div>
      <section
        className={`day-band ${isNow ? '' : 'is-past'}`}
        aria-labelledby="day-title"
      >
        <div className="page-width">
          <div
            className="day-line"
            ref={lineRef}
            onPointerDown={() => {
              slidRef.current = false;
            }}
            onPointerMove={slide}
            onClickCapture={event => {
              // The arrow keys press a radio button as well, with no detail.
              if (!slidRef.current || event.detail === 0) return;
              slidRef.current = false;
              event.preventDefault();
              event.stopPropagation();
            }}
            style={placed(at)}
          >
            <Radios
              aria-label="The front page at"
              name="edition"
              value={String(at)}
              onChange={value => onChange(Number(value))}
            >
              {EDITIONS.map((each, index) => (
                <div
                  key={each.time}
                  className={`day-stop ${index === at ? 'is-picked' : index < at ? 'is-before' : ''}`}
                  style={placed(index)}
                >
                  <Radio value={String(index)}>
                    <span className="day-time">{clock(each.time)}</span>
                    <span className="day-news">{each.news}</span>
                  </Radio>
                </div>
              ))}
            </Radios>
          </div>
          <div className="day-steps">
            {step(-1, 'Earlier front page')}
            <Paragraph className="is-strong">{edition.news}</Paragraph>
            {step(1, 'Later front page')}
          </div>
        </div>
      </section>
      <StatusRegion items={said} describe={sayIt} />
    </>
  );
}
