import { classNames, usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import type { SymbolType } from 'recharts';
import { Swatch } from './Swatch';

/** One entry of a legend. */
export interface ChartLegendItem {
  /** The series' name, which `hiddenSeries` holds. */
  name: string;
  /** What the entry says. */
  label: string;
  /** The CSS color it shows. */
  color: string;
  /** The shape of the series' marks, drawn in place of the square. */
  shape?: SymbolType | undefined;
  /** Two colors, for a series drawn in two: see `Swatch`'s `split`. */
  split?: [string, string] | undefined;
}

interface ChartLegendViewProps {
  items: ChartLegendItem[];
  /** The names of the series that are hidden. */
  hidden: string[];
  /** Hides or shows the series with this name. */
  onToggle: (name: string) => void;
}

/**
 * A chart's legend: a row of Bulma ghost buttons, one per series, each a
 * toggle (`aria-pressed`) that hides or shows it. A hidden series' swatch is
 * drawn hollow and its label greyed, so the state isn't told by color alone.
 */
export function ChartLegend({ items, hidden, onToggle }: ChartLegendViewProps) {
  const legendClass = usePrefixedClassNames(
    'chart-legend',
    'is-flex',
    'is-flex-wrap-wrap',
    'is-justify-content-center',
    'is-gap-1'
  );
  const itemClass = usePrefixedClassNames(
    'chart-legend-item',
    'button',
    'is-small',
    'is-ghost'
  );
  const shownText = usePrefixedClassNames('has-text-text');
  const hiddenText = usePrefixedClassNames('has-text-grey');
  const iconClass = usePrefixedClassNames('icon', 'is-small');
  return (
    <div className={legendClass}>
      {items.map(item => {
        const isHidden = hidden.includes(item.name);
        return (
          <button
            key={item.name}
            type="button"
            aria-pressed={!isHidden}
            className={classNames(itemClass, isHidden ? hiddenText : shownText)}
            onClick={() => onToggle(item.name)}
          >
            <span className={iconClass}>
              <Swatch
                color={item.color}
                hollow={isHidden}
                shape={item.shape}
                split={item.split}
              />
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
