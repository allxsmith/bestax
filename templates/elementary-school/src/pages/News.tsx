import { useRef, useState } from 'react';
import { useNavigationType, useSearchParams } from 'react-router';
import {
  Column,
  Columns,
  Icon,
  Input,
  StatusRegion,
  Tabs,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import { PostList } from '../blocks/post-list';
import { ResultsEmpty } from '../blocks/results-bar';
import { PageHead } from '../composites/PageHead';
import { asPost } from '../composites/posts';
import { CATEGORIES, NEWS, type Category } from '../content';

const TABS: [string, { icon?: string }][] = [
  ['All', {}],
  ...(Object.entries(CATEGORIES) as [Category, { icon: string }][]),
];

/** How many stories are on show, for a screen reader. */
const sayCount = ({ id }: { id: string }) =>
  id === '0' ? 'No stories match' : id === '1' ? '1 story' : `${id} stories`;

/**
 * The news by category, with a search. Both sit in the address, so a link
 * to a category, or a step back, opens the page as it was.
 */
export function News() {
  const [params, setParams] = useSearchParams();
  // A category the site lacks shows all the news.
  const wanted = params.get('category');
  const category = Object.keys(CATEGORIES).find(name => name === wanted);
  const asked = params.get('q') ?? '';
  const navigation = useNavigationType();
  // What's typed is held here, since the address catches up a moment later and
  // an input tied to it loses its caret. The page's own writes replace the
  // address, so any other change is a link or a step back, and is taken up.
  const [query, setQuery] = useState(asked);
  const [seen, setSeen] = useState(asked);
  if (asked !== seen) {
    setSeen(asked);
    if (navigation !== 'REPLACE') setQuery(asked);
  }
  const set = (key: string, value: string | null) =>
    setParams(
      now => {
        if (value) now.set(key, value);
        else now.delete(key);
        return now;
      },
      { replace: true, preventScrollReset: true }
    );

  // The button goes with the empty state, so focus moves to the search box.
  const search = useRef<HTMLInputElement>(null);
  const clear = () => {
    setParams({}, { preventScrollReset: true });
    search.current?.focus();
  };

  const words = query.trim().toLowerCase();
  const stories = NEWS.filter(
    story =>
      (!category || story.category === category) &&
      `${story.title} ${story.text} ${story.by}`.toLowerCase().includes(words)
  );
  const isAll = !category && !words;

  return (
    <>
      <PageHead
        title="News"
        icon="newspaper"
        text="Announcements from the office, stories from the classrooms and what the PTA is up to."
      />
      <Band aria-label="Stories">
        <Columns isDesktop>
          <Column>
            <Tabs
              aria-label="Categories"
              value={Math.max(
                TABS.findIndex(([name]) => name === category),
                0
              )}
              onChange={index => set('category', index ? TABS[index][0] : null)}
            >
              <Tabs.List>
                {TABS.map(([name, { icon }], index) => (
                  <Tabs.Tab key={name} index={index}>
                    {icon && <Icon name={icon} size="small" />}
                    <span>{name}</span>
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs>
          </Column>
          <Column sizeDesktop="3">
            <Input
              ref={search}
              type="search"
              aria-label="Search news"
              placeholder="Search news"
              iconLeftName="magnifying-glass"
              value={query}
              onChange={event => {
                setQuery(event.target.value);
                set('q', event.target.value);
              }}
            />
          </Column>
        </Columns>
        <StatusRegion
          items={isAll ? [] : [{ id: String(stories.length) }]}
          describe={sayCount}
        />
        {stories.length > 0 ? (
          <PostList
            posts={stories.map(asPost)}
            featured={isAll}
            categoryStyle="tag"
            headingLevel="h2"
          />
        ) : (
          <ResultsEmpty
            title="No stories match"
            description="Try another word, or look through all the news."
            clearLabel="Show all news"
            onClear={clear}
          />
        )}
      </Band>
    </>
  );
}
