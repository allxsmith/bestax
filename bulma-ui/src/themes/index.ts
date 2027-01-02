/**
 * The ready-made themes, published as `@allxsmith/bestax-bulma/themes`. Each
 * is the stylesheet beside this file, which the build also publishes on its
 * own, as `@allxsmith/bestax-bulma/themes/<id>.css`, so the two can't differ.
 *
 * They have an entry of their own rather than a place in the main one, and
 * `Theme` takes the theme itself rather than its name, so an app carries the
 * themes it imports and no others. Nothing else may be imported here: the
 * build serves this file's declaration to CommonJS as a copy.
 */
import berryCss from './berry.css?raw';
import brookCss from './brook.css?raw';
import butterCss from './butter.css?raw';
import daylightCss from './daylight.css?raw';
import depotCss from './depot.css?raw';
import emberCss from './ember.css?raw';
import fennelCss from './fennel.css?raw';
import highContrastCss from './high-contrast.css?raw';
import monoCss from './mono.css?raw';
import nightfallCss from './nightfall.css?raw';
import studioCss from './studio.css?raw';
import voltCss from './volt.css?raw';

/** A ready-made theme, as `Theme`'s `preset` takes it. */
export interface ThemePreset {
  /** Its name in code, such as `high-contrast`. */
  readonly id: string;
  /** Its name for people, such as `High Contrast`. */
  readonly name: string;
  /** Its stylesheet, for light and dark, with Bulma's own class names. */
  readonly css: string;
}

/** Violet on a pale lavender page, and plum at night. */
export const fennel: ThemePreset = {
  id: 'fennel',
  name: 'Fennel',
  css: fennelCss,
};

/** Railway green with signal yellow, and tall, narrow headings. */
export const depot: ThemePreset = {
  id: 'depot',
  name: 'Depot',
  css: depotCss,
};

/** Black ink on butter yellow, and gold on brown-black at night. */
export const butter: ThemePreset = {
  id: 'butter',
  name: 'Butter',
  css: butterCss,
};

/** Ink-blue buttons, teal links and a low sun for warnings. */
export const daylight: ThemePreset = {
  id: 'daylight',
  name: 'Daylight',
  css: daylightCss,
};

/** Deep teal on cream paper, with a bookish serif for headings. */
export const brook: ThemePreset = {
  id: 'brook',
  name: 'Brook',
  css: brookCss,
};

/** Terracotta and soft serif headings, lit like a wood oven. */
export const ember: ThemePreset = {
  id: 'ember',
  name: 'Ember',
  css: emberCss,
};

/** Electric indigo on clean white, pill buttons and big, tight headings. */
export const studio: ThemePreset = {
  id: 'studio',
  name: 'Studio',
  css: studioCss,
};

/** Raspberry, rounded type and soft corners. */
export const berry: ThemePreset = {
  id: 'berry',
  name: 'Berry',
  css: berryCss,
};

/** Black, white and hairlines. No shadows and no round corners. */
export const mono: ThemePreset = {
  id: 'mono',
  name: 'Mono',
  css: monoCss,
};

/** Acid lime on near-black, with monospaced headings. */
export const volt: ThemePreset = {
  id: 'volt',
  name: 'Volt',
  css: voltCss,
};

/** Ice blue on deep navy, with a moon-yellow accent. */
export const nightfall: ThemePreset = {
  id: 'nightfall',
  name: 'Nightfall',
  css: nightfallCss,
};

/** Black and white with thick edges and hard shadows, ultramarine by day and electric yellow by night. */
export const highContrast: ThemePreset = {
  id: 'high-contrast',
  name: 'High Contrast',
  css: highContrastCss,
};
