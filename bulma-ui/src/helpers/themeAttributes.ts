// INTERNAL: deliberately not exported from src/index.ts. The attributes on
// <html> that name Bulma's scheme, which `Theme`'s `colorMode` and
// `useColorMode` both write.

/**
 * The attributes on `<html>` that name Bulma's scheme. A stylesheet built with
 * a class prefix reads the prefixed one (`data-bestax-theme` for the
 * `bestax-prefixed` builds) and every other build reads `data-theme`, so
 * under a prefix both are written, whichever stylesheet is loaded.
 *
 * @param classPrefix - The `ConfigProvider`'s class prefix, or an empty string.
 * @returns The attribute names, `data-theme` first.
 */
export function themeAttributeNames(classPrefix: string): string[] {
  return classPrefix
    ? ['data-theme', `data-${classPrefix}theme`]
    : ['data-theme'];
}

/**
 * Every theme attribute on `<html>` that a mounted Theme's `colorMode` has
 * written, by name: what the attribute held before the first of them wrote
 * it, and each Theme's value, the latest writer last.
 *
 * Theme writes the attribute from a layout effect, so it is there before the
 * browser paints, and lets go of it on unmount from a passive one, so a
 * Theme that a `Suspense` fallback hides for a moment keeps the page's
 * scheme: React cleans up a hidden tree's layout effects, but not its
 * passive ones. The two run at different times, so a Theme that replaces
 * another writes before the one it replaces lets go. Keeping every writer
 * here is what stops that letting go from undoing the new Theme's value:
 * only the latest writer's departure changes the page, and the last one's
 * puts back what was there before any of them.
 */
interface SchemeAttribute {
  original: string | null;
  /** `outdated` once the visitor picked a mode after this Theme wrote. */
  writers: Array<{ order: number; value: string | null; outdated?: boolean }>;
}
const schemeAttributes = new Map<string, SchemeAttribute>();

/**
 * The attributes a visitor's color mode has a say in. Empty until something
 * on the page uses `useColorMode`, and while it is, Theme alone decides. A
 * name stays once it's in: a choice outlives the control that made it, so a
 * later route with a system Theme and no control still shows it.
 */
const colorModeNames = new Set<string>();

/**
 * What a held attribute should say: the latest Theme's value, or the page's
 * own once the visitor picked a mode over every Theme there is. A Theme with
 * `colorMode="system"` names no scheme, so with a color mode in play the
 * page's own shows through it: the visitor's choice, or a scheme it pins.
 */
const heldValue = (
  name: string,
  { original, writers }: SchemeAttribute
): string | null => {
  const latest = writers.filter(writer => !writer.outdated).pop();
  if (!latest) return original;
  return latest.value ?? (colorModeNames.has(name) ? original : null);
};

/** Set a theme attribute on `<html>`, or remove it for `null`. */
const setSchemeAttribute = (name: string, value: string | null): void => {
  const root = document.documentElement;
  if (value === null) {
    root.removeAttribute(name);
  } else {
    root.setAttribute(name, value);
  }
};

/**
 * Write one Theme's value for a theme attribute, `null` removing it, and
 * make that Theme the attribute's latest writer. Throws, recording nothing,
 * when `name` cannot be an attribute name.
 *
 * A Theme that writes the value it already holds keeps its place and leaves
 * the page alone. React runs a layout effect again when a `Suspense`
 * boundary shows its tree again, with nothing changed, and that must not
 * take the attribute back from a Theme that wrote after it.
 */
export const writeSchemeAttribute = (
  order: number,
  name: string,
  value: string | null
): void => {
  const held = schemeAttributes.get(name);
  if (
    held?.writers.some(
      writer => writer.order === order && writer.value === value
    )
  ) {
    return;
  }
  const entry = held ?? {
    original: document.documentElement.getAttribute(name),
    writers: [],
  };
  // The first write is the one that throws for a name that can't be one.
  setSchemeAttribute(
    name,
    value ?? (colorModeNames.has(name) ? entry.original : null)
  );
  entry.writers = entry.writers.filter(writer => writer.order !== order);
  entry.writers.push({ order, value });
  schemeAttributes.set(name, entry);
};

/**
 * Take one Theme off every theme attribute it wrote, except those named in
 * `keep`. An attribute it was the latest writer of goes back to the value of
 * the writer before it, or to what it held before any of them.
 */
export const releaseSchemeAttributes = (
  order: number,
  keep: readonly string[] = []
): void => {
  for (const [name, entry] of schemeAttributes) {
    const index = entry.writers.findIndex(writer => writer.order === order);
    if (index === -1 || keep.includes(name)) {
      continue;
    }
    const latest = index === entry.writers.length - 1;
    entry.writers.splice(index, 1);
    if (entry.writers.length === 0) {
      schemeAttributes.delete(name);
      setSchemeAttribute(name, entry.original);
    } else if (latest) {
      setSchemeAttribute(name, heldValue(name, entry));
    }
  }
};

/**
 * What the page itself gives a theme attribute: its value on `<html>`, or,
 * while a mounted Theme writes it, the one that Theme will put back.
 */
export const pageSchemeAttribute = (name: string): string | null => {
  const held = schemeAttributes.get(name);
  return held ? held.original : document.documentElement.getAttribute(name);
};

/**
 * Write the page's own value for a theme attribute, `null` removing it, for
 * the color mode a visitor chose. A mounted Theme that names a scheme keeps
 * it on `<html>`, and puts this value back when it unmounts, rather than one
 * the visitor has moved on from. With `override`, as when the visitor picks
 * on this page, the value goes over every Theme mounted by then, for as long
 * as they stay as they are. Throws when `name` cannot be an attribute name.
 */
export const writePageSchemeAttribute = (
  name: string,
  value: string | null,
  override: boolean
): void => {
  const held = schemeAttributes.get(name);
  if (!held) {
    setSchemeAttribute(name, value);
    colorModeNames.add(name);
    return;
  }
  colorModeNames.add(name);
  held.original = value;
  if (override) held.writers.forEach(writer => (writer.outdated = true));
  setSchemeAttribute(name, heldValue(name, held));
};
