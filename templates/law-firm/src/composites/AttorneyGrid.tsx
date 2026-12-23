import { IconText } from '@allxsmith/bestax-bulma';
import { TeamGrid, type Person } from '../blocks/team-grid';
import { areaOf, type Attorney } from '../content';
import { INITIALS } from './Initials';

const personOf = (person: Attorney): Person => ({
  id: person.slug,
  name: person.name,
  to: `/attorneys/${person.slug}`,
  role: person.title,
  roleColor: 'warning',
  roleShade: 'bold',
  avatar: INITIALS,
  meta: areaOf(person.areas[0]).title,
  footer: (
    <IconText
      display="inline-flex"
      alignItems="center"
      textSize="7"
      textColor="grey"
      iconProps={{ name: 'location-dot', size: 'small' }}
    >
      {person.office} office
    </IconText>
  ),
});

/** Attorneys as cards: initials, name, title, main area and office. */
export function AttorneyGrid({ people }: { people: Attorney[] }) {
  return (
    <TeamGrid
      layout="stacked"
      surface="bordered"
      columns={{ mobile: 1, tablet: 2, desktop: 4 }}
      nameAs="h3"
      people={people.map(personOf)}
    />
  );
}
