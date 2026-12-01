/**
 * The Bulma classes a library source's universal helper props stood for, read
 * from that source's own table. `writeHelpersAsClasses` in `props.ts` writes
 * them on the bestax parts that take no helper props, and a TODO names them
 * where it can't.
 *
 * The rule for a literal is the same for every source, which is why it lives
 * here: a falsy one (`false`, `0`, `''`) set no class in any of the source
 * libraries, so it gets none; a number is its string form, the value bestax's
 * helper props take; and `true` on a helper that takes a value gets the class
 * it set with none, or the placeholder where it set none.
 */

/**
 * One helper's class. A string is a flag's class, set by any truthy value.
 * An object is a helper that takes a value, whose class is `prefix` and the
 * value, spelled through `values` where the source spells it otherwise;
 * `placeholder` stands in for a value the codemod can't read, in a TODO, and
 * `bare` is the class the helper set when given no value, if it set one.
 * `null` is a prop the source passed to the DOM as HTML's own attribute,
 * which those parts take as it is.
 */
export type HelperClass =
  | string
  | null
  | {
      prefix: string;
      placeholder: string;
      values?: Readonly<Record<string, string>>;
      bare?: string;
    };

/** A source's helper props, by name, and the class each stood for. */
export type HelperClasses = Readonly<Record<string, HelperClass>>;

/**
 * The class helper `name` stood for with `value`, from the source's
 * `classes`: undefined is a value the codemod can't read, which gets the
 * placeholder. Null when `name` is no helper there, or the literal set no
 * class.
 */
export function helperClassHint(
  classes: HelperClasses,
  name: string,
  value: string | number | boolean | undefined
): string | null {
  const entry = Object.hasOwn(classes, name) ? classes[name] : null;
  if (entry === null || (value !== undefined && !value)) return null;
  if (typeof entry === 'string') return entry;
  if (value === true && entry.bare !== undefined) return entry.bare;
  const given =
    typeof value === 'string' || typeof value === 'number'
      ? String(value)
      : undefined;
  if (given === undefined) return `${entry.prefix}${entry.placeholder}`;
  const spelled =
    entry.values && Object.hasOwn(entry.values, given)
      ? entry.values[given]
      : given;
  return `${entry.prefix}${spelled}`;
}
