/**
 * The Templates page's data and filter state. The data is what the
 * `bestax-templates` plugin (plugins/templates.js) reads from templates/ and
 * hands the page's route, which the page puts in TemplatesData for the parts
 * below it. The filter state lives in the URL query so a filtered view is a
 * link that can be shared: `tags` (repeated chip ids), `operator` (`AND`, or absent for
 * OR) and `name` (the search). The query hooks are the ones the Docusaurus
 * showcase uses, and like it the page renders unfiltered on the server and
 * applies the query once it hydrates.
 */
import { createContext, useCallback, useContext, useMemo } from 'react';
import { useQueryString, useQueryStringList } from '@docusaurus/theme-common';
import { buildChips, filterTemplates } from './chips';

/** The route's data, for the page's parts. */
export const TemplatesData = createContext(null);

/** `{ taxonomy, templates }`, the templates in the gallery's order. */
export function useTemplatesData() {
  return useContext(TemplatesData);
}

/** The filter chips the templates have, in the page's order. */
export function useChips() {
  const { taxonomy, templates } = useTemplatesData();
  return useMemo(() => buildChips(taxonomy, templates), [taxonomy, templates]);
}

export function useSearchName() {
  return useQueryString('name');
}

/** The chips in the query, keeping only known ones, in the page's order. */
export function useTags() {
  const chips = useChips();
  const [tags, setTags] = useQueryStringList('tags');
  const known = useMemo(
    () => chips.map(chip => chip.id).filter(id => tags.includes(id)),
    [chips, tags]
  );
  return [known, setTags];
}

export function useOperator() {
  const [value, setValue] = useQueryString('operator');
  const operator = value === 'AND' ? 'AND' : 'OR';
  const toggle = useCallback(
    () => setValue(operator === 'OR' ? 'AND' : null),
    [operator, setValue]
  );
  return [operator, toggle];
}

export function useFilteredTemplates() {
  const { templates } = useTemplatesData();
  const chips = useChips();
  const [picked] = useTags();
  const [operator] = useOperator();
  const [name] = useSearchName();
  return useMemo(
    () => filterTemplates(templates, chips, { picked, operator, name }),
    [templates, chips, picked, operator, name]
  );
}

/** Whether any filter is set, which decides between sections and one list. */
export function useIsFiltered() {
  const [tags] = useTags();
  const [name] = useSearchName();
  return tags.length > 0 || name.trim() !== '';
}
