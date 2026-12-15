import React, { useId, useState } from 'react';
import clsx from 'clsx';
import { AXES, toggleValue } from './gallery.mjs';
import styles from './styles.module.css';

/**
 * One value's checkbox with its count. A value no template would show greys
 * out and can't be picked, unless it is already picked, so it can always be
 * unpicked. `onChange` hears whether the reader picked it or unpicked it.
 */
function ValueCheckbox({ facet, value, state, setState, counts, onChange }) {
  const id = useId();
  const checked = (state.filters[facet.id] ?? []).includes(value.id);
  const count = counts[value.id] ?? 0;
  const disabled = !checked && count === 0;
  return (
    <li>
      <span className={clsx(styles.value, disabled && styles.valueEmpty)}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={() => {
            onChange?.(!checked);
            setState(toggleValue(state, facet.id, value.id));
          }}
        />
        <label htmlFor={id} title={value.description}>
          {value.label}
        </label>
        <span className={styles.count} aria-hidden="true">
          {count}
        </span>
        <span className={styles.srOnly}>
          {count === 1 ? ', 1 template' : `, ${count} templates`}
        </span>
      </span>
    </li>
  );
}

/** The parents among a filter's values that have a picked value in them. */
const parentsPicked = (facet, picked) =>
  facet.values
    .filter(
      value =>
        value.children.length > 0 &&
        [value, ...value.children].some(item => picked.includes(item.id))
    )
    .map(value => value.id);

/**
 * A filter, folding away: Kind and Industry start open, and a filter opens
 * once a value in it is picked. A parent's children show once it or one of
 * them is picked, and stay until the reader unpicks the parent, so unpicking
 * the last child leaves the list, and the focus, where they were. Whether
 * either is open is the reader's from then on: unpicking a value folds
 * nothing.
 */
function Facet({ facet, state, setState, counts, startOpen }) {
  const labelId = useId();
  const picked = state.filters[facet.id] ?? [];
  const [open, setOpen] = useState(startOpen || picked.length > 0);
  const [expanded, setExpanded] = useState(() => parentsPicked(facet, picked));
  // When the picks change (a tick, a link, the query applied once the page
  // hydrates), open what they reach, as React's "adjusting state when a prop
  // changes" does it: during render, without an effect.
  const key = picked.join('|');
  const [seen, setSeen] = useState(key);
  if (key !== seen) {
    setSeen(key);
    const more = parentsPicked(facet, picked).filter(
      id => !expanded.includes(id)
    );
    if (more.length > 0) setExpanded([...expanded, ...more]);
    if (picked.length > 0 && !open) setOpen(true);
  }
  const props = { facet, state, setState, counts };
  return (
    <details
      className={styles.facet}
      open={open}
      onToggle={event => setOpen(event.currentTarget.open)}
    >
      <summary id={labelId} title={facet.description}>
        {facet.label}
        {picked.length > 0 && (
          <span className={styles.pickedCount}>
            {' '}
            ({picked.length}
            <span className={styles.srOnly}> picked</span>)
          </span>
        )}
      </summary>
      {/* The group is a wrapper, since a role on the list itself would
          leave its items in no list. */}
      <div role="group" aria-labelledby={labelId}>
        <ul className={clsx('clean-list', styles.values)}>
          {facet.values.map(value => (
            <React.Fragment key={value.id}>
              <ValueCheckbox
                value={value}
                {...props}
                onChange={isPicked => {
                  if (isPicked && value.children.length > 0) {
                    setExpanded(list =>
                      list.includes(value.id) ? list : [...list, value.id]
                    );
                  } else if (!isPicked) {
                    setExpanded(list => list.filter(id => id !== value.id));
                  }
                }}
              />
              {expanded.includes(value.id) && (
                <li>
                  <ul
                    className={clsx(
                      'clean-list',
                      styles.values,
                      styles.children
                    )}
                    aria-label={`${value.label} subcategories`}
                  >
                    {value.children.map(child => (
                      <ValueCheckbox key={child.id} value={child} {...props} />
                    ))}
                  </ul>
                </li>
              )}
            </React.Fragment>
          ))}
        </ul>
      </div>
    </details>
  );
}

/** Every filter, in the panel's order. */
export default function FilterPanel({ facets, state, setState, counts }) {
  return (
    <div className={styles.facets}>
      {facets.map(facet => (
        <Facet
          key={facet.id}
          facet={facet}
          state={state}
          setState={setState}
          counts={counts[facet.id] ?? {}}
          startOpen={AXES.some(axis => axis.id === facet.id)}
        />
      ))}
    </div>
  );
}
