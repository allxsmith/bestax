import { NOW, RESUME, type Language } from '../data/resume';
import { Hit } from './Hit';

const FIRST = Math.min(...RESUME.languages.map(({ from }) => from));
const end = ({ to }: Language) => (to === 'now' ? NOW : to);
const place = (year: number) =>
  `${Math.round(((year - FIRST) / (NOW - FIRST)) * 1000) / 10}%`;
/** Every third year has its figure, and the last has room to be read. */
const YEARS = Array.from(
  { length: Math.ceil((NOW - FIRST) / 3) },
  (_, index) => FIRST + index * 3
);

/** The side of its bar with more room, or nowhere if the bar takes it all. */
function noteAt(each: Language) {
  const before = each.from - FIRST;
  const after = NOW - end(each);
  if (Math.max(before, after) < 3) return undefined;
  return after >= before
    ? { insetInlineStart: place(end(each)) }
    : { insetInlineEnd: place(FIRST + NOW - each.from) };
}

/** Each language from the year it began, the ones of most days in color. */
export function LanguageBars() {
  return (
    <div className="bars">
      <div className="bars-years" aria-hidden="true">
        {YEARS.map((year, index) => (
          <span
            key={year}
            className={index % 2 ? 'is-wide-only' : undefined}
            style={{ insetInlineStart: place(year) }}
          >
            {year}
          </span>
        ))}
      </div>
      <ul>
        {RESUME.languages.map(each => {
          const side = each.note ? noteAt(each) : undefined;
          return (
            <li key={each.name}>
              <b>
                <Hit>{each.name}</Hit>
              </b>
              <span className="sr-only">
                ,{' '}
                {each.to === 'now'
                  ? `since ${each.from}`
                  : `${each.from} to ${each.to}`}
                {each.mostDays && ', most days now'}
                {each.note && `, ${each.note}`}
              </span>
              <span className="bars-track">
                <span
                  className={`bar${each.to !== 'now' ? ' is-past' : each.mostDays ? ' is-most' : ''}`}
                  style={{
                    insetInlineStart: place(each.from),
                    inlineSize: place(FIRST + end(each) - each.from),
                  }}
                />
                {each.note && side && (
                  <span
                    className={`bars-note${side.insetInlineEnd ? ' is-before' : ''}`}
                    style={side}
                    aria-hidden="true"
                  >
                    <Hit>{each.note}</Hit>
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="bars-key" aria-hidden="true">
        <i className="bar is-most" />
        Most days now
      </p>
    </div>
  );
}
