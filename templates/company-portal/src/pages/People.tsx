import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  EmptyState,
  Icon,
  Input,
  Select,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { Face } from '../composites/Face';
import { sayIt, useBringUp, useSay } from '../composites/hooks';
import { Card, PageTitle } from '../composites/Parts';
import { PeopleTabs } from '../composites/PeopleTabs';
import { PersonCard } from '../composites/PersonCard';
import { FLOORS, floorOf } from '../data/floors';
import { EVERYONE, ME, PEOPLE, TEAMS, personOf } from '../data/people';
import { useStore } from '../data/store';
import { spotOf, whereWords } from '../data/where';
import { squash } from '../data/words';

const ALL = 'all';

export function People() {
  const state = useStore();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const team = params.get('team') ?? '';
  const isIn = params.get('in') !== 'anyone';
  const asked = params.get('person');
  // It opens on Casey's own floor, or the floor of whoever a link names. A
  // search looks on all of them.
  const askedFor = personOf(asked);
  const floor =
    params.get('floor') ??
    (query
      ? ALL
      : askedFor
        ? (spotOf(askedFor, state)?.floor.id ?? ALL)
        : 'studio');
  const [said, say] = useSay();
  useBringUp('person', asked);

  const shown = useMemo(() => {
    const words = squash(query).split(/\s+/).filter(Boolean);
    return PEOPLE.filter(person => {
      const where = whereWords(person, state);
      const text = squash(
        [
          person.name,
          person.job,
          person.team,
          person.askAbout,
          where.words,
        ].join(' ')
      );
      return (
        words.every(word => text.includes(word)) &&
        (!team || person.team === team) &&
        (!isIn || where.isIn || person.id === asked) &&
        (floor === ALL || spotOf(person, state)?.floor.id === floor)
      );
    });
  }, [query, team, floor, isIn, asked, state]);

  const person = askedFor ?? shown[0];
  const change = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const toPerson = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('person', id);
    return `/people?${next.toString()}`;
  };

  return (
    <>
      <PageTitle title="People" aside={<PeopleTabs />}>
        {EVERYONE} of us, on three floors.
      </PageTitle>
      <StatusRegion items={said} describe={sayIt} />
      <div className="filters" role="search">
        <Input
          aria-label="Find someone"
          type="search"
          placeholder="A name, a job, or “glaze”"
          iconLeftName="magnifying-glass"
          value={query}
          onChange={event => change('q', event.target.value)}
          onBlur={() => query && say(`${shown.length} people match ${query}`)}
          controlClassName="filter-search"
        />
        <Select
          aria-label="Floor"
          value={floor}
          onChange={event => change('floor', event.target.value)}
        >
          <option value={ALL}>Every floor</option>
          {FLOORS.map(({ id, name }) => (
            <option key={id} value={id}>
              {name} floor
            </option>
          ))}
        </Select>
        <Select
          aria-label="Team"
          value={team}
          onChange={event => change('team', event.target.value)}
        >
          <option value="">Every team</option>
          {TEAMS.map(({ name }) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        <Select
          aria-label="Who to show"
          value={isIn ? '' : 'anyone'}
          onChange={event => change('in', event.target.value)}
        >
          <option value="">In today</option>
          <option value="anyone">Anyone</option>
        </Select>
      </div>

      {shown.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Icon name="user-group" />}
            title="Nobody by that name"
            titleAs="h2"
            description={`Try fewer letters, or show ${isIn ? 'anyone, in or not' : 'every floor and team'}.`}
          />
        </Card>
      ) : (
        <div className="with-side is-people">
          <Card className="is-flush">
            <ul className="rows">
              {shown.map(each => {
                const where = whereWords(each, state);
                const isOpen = each === person;
                return (
                  <li
                    key={each.id}
                    className={isOpen ? 'is-picked' : undefined}
                  >
                    <Face person={each} size={48} />
                    <div>
                      <Link
                        to={toPerson(each.id)}
                        className="row-link"
                        aria-current={isOpen ? 'true' : undefined}
                        preventScrollReset
                      >
                        {each.name}
                      </Link>
                      {each.id === ME && (
                        <span className="is-quiet"> (you)</span>
                      )}
                      <p className="is-quiet is-small">{each.job}</p>
                    </div>
                    <span className={`row-where${where.isIn ? ' is-in' : ''}`}>
                      {where.words}
                    </span>
                    <Icon name="chevron-right" size="small" />
                  </li>
                );
              })}
            </ul>
          </Card>
          {person && (
            <div className="sticky-side" id="person" tabIndex={-1}>
              <PersonCard key={person.id} person={person} />
            </div>
          )}
        </div>
      )}
      {shown.length > 0 && (
        <p className="is-quiet is-small under-list">
          {shown.length} of the {PEOPLE.length} people in this demo
          {floor !== ALL ? `, on the ${floorOf(floor)?.name ?? ''} floor` : ''}.
        </p>
      )}
    </>
  );
}
