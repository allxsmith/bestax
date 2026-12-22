import { FilterPanel, useFilters, type Facet } from '../blocks/filter-panel';
import { Band } from '../blocks/marketing-kit';
import { ResultsBar, ResultsEmpty } from '../blocks/results-bar';
import { TeamGrid, type Person, type TeamTone } from '../blocks/team-grid';
import { Block } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead';
import { EmailButton } from '../composites/PersonLine';
import { bareName, STAFF, type StaffMember } from '../content';

const TONES: Record<StaffMember['group'], TeamTone> = {
  Leadership: 'primary',
  Office: 'info',
  Support: 'success',
  Specials: 'warning',
  Classrooms: 'primary',
};

const FACETS: Facet<StaffMember>[] = [
  {
    id: 'group',
    title: 'Who',
    kind: 'segmented',
    accessor: member => member.group,
    options: [
      { value: '', label: 'Everyone' },
      ...Object.keys(TONES).map(group => ({ value: group, label: group })),
    ],
  },
];

const initials = (name: string) => {
  const words = bareName(name).split(' ');
  return `${words[0][0]}${words.at(-1)![0]}`;
};

const asPerson = (member: StaffMember): Person => ({
  name: member.name,
  role: member.role,
  meta: member.room,
  avatar: {
    color: TONES[member.group],
    shade: 'soft',
    initials: initials(member.name),
  },
  end: <EmailButton name={member.name} />,
});

export function Staff() {
  const staff = useFilters({
    items: STAFF,
    facets: FACETS,
    search: member => `${member.name} ${member.role} ${member.room}`,
  });
  // The button goes with the empty state, so focus moves to the search box.
  const clear = () => {
    staff.clearAll();
    document
      .querySelector<HTMLInputElement>('#staff-filters input[type="search"]')
      ?.focus();
  };
  return (
    <>
      <PageHead
        title="Staff directory"
        icon="users"
        text="Every teacher and staff member, with the best way to reach them during the school day."
      />
      <Band aria-label="Staff">
        <Block id="staff-filters">
          <FilterPanel
            layout="bar"
            facets={staff.facets}
            values={staff.values}
            onChange={staff.setValues}
            search={{
              label: 'Search by name, grade or room',
              placeholder: 'Name, grade or room',
              value: staff.query,
              onChange: staff.setQuery,
            }}
          />
        </Block>
        <Block>
          <ResultsBar
            count={staff.results.length}
            noun={['person', 'people']}
          />
        </Block>
        {staff.results.length > 0 ? (
          <TeamGrid
            layout="full"
            surface="bordered"
            nameAs="h2"
            people={staff.results.map(asPerson)}
          />
        ) : (
          <ResultsEmpty
            title="Nobody by that name"
            description="Try a last name, a grade or a room."
            clearLabel="Show everyone"
            onClear={clear}
          />
        )}
      </Band>
    </>
  );
}
