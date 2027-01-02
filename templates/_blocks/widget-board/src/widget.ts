/**
 * What a widget is: one file that gives a name, the sizes it can take, the
 * settings a person can change and the component that draws it. The board does
 * the rest. `defineWidget` works out the type of each setting from the list.
 */
import type { ComponentType } from 'react';

/** How much of the board a widget takes: 1×1, 2×1, 1×2 or 2×2, columns by rows. */
export type WidgetSize = 'small' | 'wide' | 'tall' | 'large';

export interface Option {
  value: string;
  label: string;
}

/** One setting. The board draws its control, and checks what was saved for it. */
export type Field<T = unknown> = {
  label: string;
  /** What it holds until someone changes it, and again if what was saved is no good. */
  start: T;
} & (
  | {
      kind: 'choice';
      /** The list, or a hook that returns it, such as the house's rooms. */
      options: readonly Option[] | (() => readonly Option[]);
    }
  | { kind: 'toggle' }
  | { kind: 'number'; min: number; max: number; step: number }
  | { kind: 'text'; maxLength: number }
);

export type Fields = Record<string, Field>;

/** The values of a list of settings, each with its own type. */
export type Values<F> = {
  [K in keyof F]: F[K] extends Field<infer T> ? T : never;
};

/** One of a list. */
export const choice = (
  label: string,
  options: readonly Option[] | (() => readonly Option[]),
  start: string
): Field<string> => ({ kind: 'choice', label, options, start });

/** On or off. */
export const toggle = (label: string, start: boolean): Field<boolean> => ({
  kind: 'toggle',
  label,
  start,
});

/** A number between two others. */
export const number = (
  label: string,
  start: number,
  { min, max, step = 1 }: { min: number; max: number; step?: number }
): Field<number> => ({ kind: 'number', label, start, min, max, step });

/** A line of words. */
export const text = (
  label: string,
  start = '',
  { maxLength = 120 }: { maxLength?: number } = {}
): Field<string> => ({ kind: 'text', label, start, maxLength });

export interface WidgetProps<S> {
  /** What the person chose, already checked. */
  settings: S;
  size: WidgetSize;
}

export interface WidgetDefinition<F extends Fields> {
  /** Names it in saved boards, so never change it once people use it. */
  id: string;
  name: string;
  /** One line, for the picker. */
  about: string;
  /** A Font Awesome Free icon. */
  icon: string;
  /** The sizes it can take. It starts at the first. */
  sizes: readonly [WidgetSize, ...WidgetSize[]];
  settings?: F;
  /**
   * Its heading, when its name alone doesn't say which one it is. `labels` has
   * the words of each choice picked, such as a room's name for its id.
   */
  title?: (
    settings: Values<F>,
    labels: Readonly<Record<string, string | undefined>>
  ) => string;
  /** Fills the tile edge to edge and draws no heading, for a picture. */
  isFull?: boolean;
  component: ComponentType<WidgetProps<Values<F>>>;
}

/** A widget as the board holds it, whatever its settings are. */
export type Widget = WidgetDefinition<Fields>;

/** Gives the widget back as it is, with the types of its settings worked out. */
export function defineWidget<F extends Fields = Record<never, never>>(
  widget: WidgetDefinition<F>
): Widget {
  // The board hands a widget only values it has checked against `settings`.
  return widget as unknown as Widget;
}

/** A field's list, called each time the same way, since it may be a hook. */
const optionsOf = (field: Field): readonly Option[] =>
  field.kind !== 'choice'
    ? []
    : typeof field.options === 'function'
      ? field.options()
      : field.options;

/** Each choice's list, by the setting's name. Call it where a hook may run. */
// A widget may hand over a hook as its list, which no rule can see from here.
// eslint-disable-next-line @eslint-react/no-unnecessary-use-prefix
export function useOptions(widget: Widget): Record<string, readonly Option[]> {
  return Object.fromEntries(
    Object.entries(widget.settings ?? {}).map(([name, field]) => [
      name,
      optionsOf(field),
    ])
  );
}

/** The words of each choice picked, by the setting's name. */
export const labelsOf = (
  options: Record<string, readonly Option[]>,
  settings: Record<string, unknown>
): Record<string, string | undefined> =>
  Object.fromEntries(
    Object.entries(options).map(([name, list]) => [
      name,
      list.find(option => option.value === settings[name])?.label,
    ])
  );

/** Whether `value` is one this setting can hold. */
export function isGood(
  field: Field,
  options: readonly Option[],
  value: unknown
): boolean {
  switch (field.kind) {
    case 'choice':
      // An empty list is one still loading, which is no reason to drop a pick.
      return options.length
        ? options.some(option => option.value === value)
        : typeof value === 'string';
    case 'toggle':
      return typeof value === 'boolean';
    case 'number':
      return (
        typeof value === 'number' && value >= field.min && value <= field.max
      );
    case 'text':
      return typeof value === 'string' && value.length <= field.maxLength;
  }
}

/** The settings to draw with: what was saved, and the start for what's no good. */
export function valuesOf(
  widget: Widget,
  options: Record<string, readonly Option[]>,
  saved: Record<string, unknown>
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(widget.settings ?? {}).map(([name, field]) => {
      const list = options[name] ?? [];
      if (Object.hasOwn(saved, name) && isGood(field, list, saved[name]))
        return [name, saved[name]];
      // A list that no longer has the start, such as rooms, gives its first.
      const start = isGood(field, list, field.start)
        ? field.start
        : (list[0]?.value ?? field.start);
      return [name, start];
    })
  );
}
