import React, { useId } from 'react';
import clsx from 'clsx';
import { AXES, toggleValue } from './gallery.mjs';
import styles from './styles.module.css';

/**
 * One value's checkbox with its count. A value no template would show greys
 * out and can't be picked, unless it is already picked, so it can always be
 * unpicked.
 */
function ValueCheckbox({ facet, value, state, setState, counts }) {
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
          onChange={() => setState(toggleValue(state, facet.id, value.id))}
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

/**
 * A filter: its values, with a parent's children shown once the parent or
 * one of them is picked. It folds away; Kind and Industry, and any filter
 * with a value picked, start open.
 */
function Facet({ facet, state, setState, counts, open }) {
  const labelId = useId();
  const picked = state.filters[facet.id] ?? [];
  const props = { facet, state, setState, counts };
  return (
    <details className={styles.facet} open={open || picked.length > 0}>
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
          {facet.values.map(value => {
            const showChildren =
              value.children.length > 0 &&
              [value, ...value.children].some(item => picked.includes(item.id));
            return (
              <React.Fragment key={value.id}>
                <ValueCheckbox value={value} {...props} />
                {showChildren && (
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
                        <ValueCheckbox
                          key={child.id}
                          value={child}
                          {...props}
                        />
                      ))}
                    </ul>
                  </li>
                )}
              </React.Fragment>
            );
          })}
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
          open={AXES.some(axis => axis.id === facet.id)}
        />
      ))}
    </div>
  );
}
