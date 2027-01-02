import { useId } from 'react';
import {
  Box,
  Button,
  Container,
  Paragraph,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
  classNames,
} from '@allxsmith/bestax-bulma';
import { s } from '../blocks/skelderby-world';
import { useIsWide, useTitle } from '../composites/hooks';
import { useSilenced } from '../composites/useSilenced';
import { useWatching } from '../composites/watching';
import { blindTo, names, type SourceDay } from '../data/day';
import type { Watch } from '../data/store';

/** Which watch reads which source, and what stops being watched without one. */
export function CoverPage() {
  useTitle('What covers what');
  const { days, silent, watches, say } = useWatching();
  const isWide = useIsWide();
  const headId = useId();
  const really = silent.map(day => day.id);
  const { off, isPicked, set } = useSilenced(
    days.map(day => day.id),
    really
  );
  // A watch can't see through a source that isn't connected at all, either.
  const absent = watches
    .flatMap(watch => watch.needs)
    .filter(id => !days.some(day => day.id === id));
  const inWords = (ids: string[]) => {
    const count = blindTo(watches, [...ids, ...absent]).length;
    return count === 0
      ? `All ${watches.length} watches can see`
      : `${count} of ${watches.length} watches ${s(count, 'goes', 'go')} blind`;
  };
  const change = (next: string[] | null) => {
    set(next);
    say(`${inWords(next ?? really)}.`);
  };
  const flip = ({ id }: SourceDay) =>
    change(off.includes(id) ? off.filter(one => one !== id) : [...off, id]);
  const shown = { days, watches, off: [...off, ...absent], flip };

  return (
    <Container className="page-width page-top">
      <Title as="h1" id={headId} tabIndex={-1} mb="4">
        {inWords(off)}
      </Title>
      <div className="cover-lead">
        <Paragraph className="is-quiet page-lead">
          {days.length > 0
            ? 'Press a source to silence it and see what stops being watched.'
            : 'No source is connected yet.'}
          {silent.length > 0 &&
            ` ${names(silent.map(day => day.name))} ${silent.length === 1 && !silent[0]!.name.endsWith('s') ? 'is' : 'are'} silent for real.`}
        </Paragraph>
        {isPicked && (
          <Button
            onClick={() => {
              change(null);
              document.getElementById(headId)?.focus({ preventScroll: true });
            }}
          >
            Back to how it is
          </Button>
        )}
      </div>
      {isWide ? <Grid {...shown} /> : <Lists {...shown} />}
      <ul className="keys is-quiet">
        {isWide && (
          <>
            <li className="with-mark">
              <span className="eye" aria-hidden="true" />
              Reads it
            </li>
            <li className="with-mark">
              <span className="eye is-shut" aria-hidden="true" />
              Would read it, if it weren’t silent
            </li>
          </>
        )}
        <li>A watch missing one of its two sources counts as blind.</li>
      </ul>
    </Container>
  );
}

interface Shown {
  days: SourceDay[];
  watches: Watch[];
  off: string[];
  flip: (day: SourceDay) => void;
}

const Grid = ({ days, watches, off, flip }: Shown) => (
  <Box className="cover">
    <Table isFullwidth className="cover-table" aria-label="What covers what">
      <Thead>
        <Tr>
          <Td />
          {days.map(day => (
            <Th key={day.id} scope="col">
              <Silencer day={day} off={off} flip={flip} />
            </Th>
          ))}
        </Tr>
      </Thead>
      <Tbody>
        {watches.map(watch => (
          <Tr key={watch.id}>
            <Th
              scope="row"
              className={
                blindTo([watch], off).length > 0 ? 'is-blind' : undefined
              }
            >
              {watch.name}
            </Th>
            {days.map(({ id }) => {
              if (!watch.needs.includes(id)) return <Td key={id} />;
              const isShut = off.includes(id);
              return (
                <Td key={id}>
                  <span
                    className={classNames('eye', { 'is-shut': isShut })}
                    aria-hidden="true"
                  />
                  <span className="is-sr-only">
                    {isShut ? 'Would read it' : 'Reads it'}
                  </span>
                </Td>
              );
            })}
          </Tr>
        ))}
      </Tbody>
    </Table>
  </Box>
);

const Lists = ({ days, watches, off, flip }: Shown) => (
  <>
    <div className="silencers" role="group" aria-label="Sources to silence">
      {days.map(day => (
        <Silencer key={day.id} day={day} off={off} flip={flip} />
      ))}
    </div>
    <Box className="cover">
      <ul className="lines" aria-label="Watches">
        {watches.map(watch => {
          const isBlind = blindTo([watch], off).length > 0;
          return (
            <li key={watch.id} className="two-sides">
              <strong>{watch.name}</strong>
              <span className={isBlind ? 'night-tag' : 'is-quiet'}>
                {isBlind ? 'Blind' : 'Watching'}
              </span>
              <span className="is-quiet">
                {names(
                  watch.needs.map(
                    id => days.find(day => day.id === id)?.name ?? id
                  )
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Box>
  </>
);

const Silencer = ({
  day,
  off,
  flip,
}: { day: SourceDay } & Pick<Shown, 'off' | 'flip'>) => (
  <Button
    className="silencer"
    aria-pressed={off.includes(day.id)}
    onClick={() => flip(day)}
  >
    {day.name.replace('-', '\u2011')}
  </Button>
);
