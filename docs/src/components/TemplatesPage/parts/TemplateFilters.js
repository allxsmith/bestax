import React, { useId } from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import { useClearQueryString } from '@docusaurus/theme-common';
import shared from '@site/src/components/ComponentComparison/styles.module.css';
import {
  useChips,
  useFilteredTemplates,
  useOperator,
  useSearchName,
  useTags,
  useTemplatesData,
} from '../utils';
import styles from './styles.module.css';

/** One chip's checkbox; its description is the tooltip. */
function TagCheckbox({ chip }) {
  const id = useId();
  const [tags, setTags] = useTags();
  const { label, description, color } = chip;
  const checked = tags.includes(chip.id);
  const toggle = () =>
    setTags(list =>
      list.includes(chip.id)
        ? list.filter(t => t !== chip.id)
        : [...list, chip.id]
    );
  return (
    <li>
      <input
        id={id}
        type="checkbox"
        className={clsx(shared.srOnly, styles.tagInput)}
        checked={checked}
        onChange={toggle}
        aria-describedby={`${id}-description`}
      />
      <label
        htmlFor={id}
        title={description}
        className={clsx(shared.chip, checked && shared.chipOn)}
        style={{ '--lib-color': color }}
      >
        <span className={shared.chipSwatch} aria-hidden="true" />
        {label}
      </label>
      <span id={`${id}-description`} hidden>
        {description}
      </span>
    </li>
  );
}

/** OR shows a template with any picked tag, AND only one with all of them. */
function OperatorToggle() {
  const id = useId();
  const [operator, toggle] = useOperator();
  return (
    <span>
      <input
        id={id}
        type="checkbox"
        className={clsx(shared.srOnly, styles.operatorInput)}
        checked={operator === 'AND'}
        onChange={toggle}
      />
      <label
        htmlFor={id}
        className={styles.operatorLabel}
        title="OR shows templates with any picked tag, AND only those with all of them"
      >
        <span className={shared.srOnly}>Match all picked tags</span>
        <span
          aria-hidden="true"
          className={clsx(styles.op, operator === 'OR' && styles.opOn)}
        >
          OR
        </span>
        <span
          aria-hidden="true"
          className={clsx(styles.op, operator === 'AND' && styles.opOn)}
        >
          AND
        </span>
      </label>
    </span>
  );
}

function ResultCount() {
  const shown = useFilteredTemplates().length;
  const total = useTemplatesData().templates.length;
  const noun = n => (n === 1 ? 'template' : 'templates');
  return (
    <p className={shared.resultCount} aria-live="polite">
      {shown === total
        ? `${total} ${noun(total)}`
        : `Showing ${shown} of ${total} ${noun(total)}`}
    </p>
  );
}

export default function TemplateFilters() {
  const chips = useChips();
  const [name, setName] = useSearchName();
  const clearAll = useClearQueryString();
  return (
    <section className="container">
      <div className={shared.filters}>
        <div className={styles.filtersHead}>
          <Heading as="h2" className={styles.filtersTitle}>
            Filters
          </Heading>
          <ResultCount />
        </div>
        <fieldset className={styles.tagSet}>
          <legend className={shared.filterLabel}>Tags</legend>
          <ul className={clsx('clean-list', shared.chips)}>
            {chips.map(chip => (
              <TagCheckbox key={chip.id} chip={chip} />
            ))}
          </ul>
        </fieldset>
        <div className={shared.filterRow}>
          <label className={shared.search}>
            <span className={shared.srOnly}>
              Search templates by title, description, author or tag
            </span>
            <input
              type="search"
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder="Search by title, description, author or tag"
            />
          </label>
          <OperatorToggle />
          <button type="button" className={shared.reset} onClick={clearAll}>
            Clear All
          </button>
        </div>
      </div>
    </section>
  );
}
