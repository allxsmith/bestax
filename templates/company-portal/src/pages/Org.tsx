import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button, TreeView } from '@allxsmith/bestax-bulma';
import { Face } from '../composites/Face';
import { useBringUp, useIsNarrow } from '../composites/hooks';
import { Card, PageTitle } from '../composites/Parts';
import { PeopleTabs } from '../composites/PeopleTabs';
import { PersonCard } from '../composites/PersonCard';
import { ME, UNDER, me, personOf, teamOf, type Person } from '../data/people';

const TOP = personOf('halina-crowther')!;

const countWords = (id: string) =>
  UNDER[id] ? `${UNDER[id]} people` : undefined;

/** The five heads under Halina, and the team of whoever is open. */
export function Org() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const isNarrow = useIsNarrow();
  const person = personOf(new URLSearchParams(search).get('person')) ?? me;
  useBringUp('person', person.id, isNarrow);
  const heads = [...teamOf(TOP.id)].sort((a, b) => UNDER[b.id]! - UNDER[a.id]!);
  // The branch that's open holds the person who's picked.
  const openFor = (each: Person) =>
    heads.find(({ id }) => id === each.id || id === each.boss)?.id ?? null;
  const [open, setOpen] = useState(openFor(person));
  const [last, setLast] = useState(person.id);
  if (last !== person.id) {
    setLast(person.id);
    setOpen(openFor(person) ?? open);
  }
  const pick = (id: string) =>
    void navigate(`/people/org?person=${id}`, {
      replace: true,
      preventScrollReset: true,
    });

  // Keep the branch in view where the chart is wider than its box.
  useEffect(() => {
    if (isNarrow) return;
    const box = document.getElementById('org-chart');
    const at = box?.querySelector<HTMLElement>('.org-branch.is-open');
    if (box && at)
      box.scrollLeft = at.offsetLeft + at.offsetWidth / 2 - box.clientWidth / 2;
  }, [isNarrow, open]);

  const card = (each: Person, isHead: boolean) => (
    <Button
      className={`org-card${each.id === person.id ? ' is-picked' : ''}`}
      aria-pressed={each.id === person.id}
      onClick={() => {
        if (isHead) setOpen(each.id);
        pick(each.id);
      }}
    >
      <Face person={each} />
      <span>
        <b>{each.name}</b>
        <span className="is-quiet">{each.job}</span>
        {countWords(each.id) && (
          <span className="org-count">{countWords(each.id)}</span>
        )}
      </span>
    </Button>
  );

  const label = (each: Person) => (
    <span className="tree-who">
      <Face person={each} />
      <span>
        <b>{each.name}</b>
        <span className="is-quiet is-small">
          {[each.job, countWords(each.id)].filter(Boolean).join('. ')}
        </span>
      </span>
    </span>
  );

  return (
    <>
      <PageTitle title="Who works with whom" aside={<PeopleTabs />}>
        Pick anyone to see the people around them.
      </PageTitle>
      {isNarrow ? (
        <Card className="org-tree">
          <TreeView
            aria-label="Who works with whom"
            selectionMode="single"
            selected={person.id}
            onSelectedChange={pick}
            defaultExpanded={[TOP.id, openFor(person) ?? 'ramona-ejiofor']}
          >
            <TreeView.Item value={TOP.id} label={label(TOP)}>
              {heads.map(head => (
                <TreeView.Item
                  key={head.id}
                  value={head.id}
                  label={label(head)}
                >
                  {teamOf(head.id).map(each => (
                    <TreeView.Item
                      key={each.id}
                      value={each.id}
                      label={label(each)}
                    />
                  ))}
                </TreeView.Item>
              ))}
            </TreeView.Item>
          </TreeView>
        </Card>
      ) : (
        <div className="org-chart" id="org-chart">
          <div className="org-top">{card(TOP, false)}</div>
          <ul>
            {heads.map(head => (
              <li
                key={head.id}
                className={`org-branch${head.id === open ? ' is-open' : ''}`}
              >
                {card(head, true)}
                {head.id === open && (
                  <ul className="org-team">
                    {teamOf(head.id).map(each => (
                      <li key={each.id}>{card(each, false)}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="org-person" id="person" tabIndex={-1}>
        <PersonCard key={person.id} person={person} />
        <Card>
          <h2 className="hd is-card">
            {person.id === ME
              ? 'The people around you'
              : 'The people around them'}
          </h2>
          <ul className="pile is-tight around">
            {around(person).map(({ who, why }) => (
              <li key={who.id} className="who">
                <Face person={who} />
                <div>
                  <Button className="link-button" onClick={() => pick(who.id)}>
                    {who.name}
                  </Button>
                  <p className="is-quiet is-small">{why}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

/** Who leads them, who they lead, and who they sit beside in the team. */
function around(person: Person) {
  const boss = personOf(person.boss);
  const led = teamOf(person.id);
  const beside = boss
    ? teamOf(boss.id).filter(({ id }) => id !== person.id)
    : [];
  return [
    ...(boss ? [{ who: boss, why: `${boss.job}. Leads the team` }] : []),
    ...led.map(who => ({ who, why: who.job })),
    ...(led.length === 0 ? beside.map(who => ({ who, why: who.job })) : []),
  ];
}
