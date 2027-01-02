import React, {
  useEffect,
  useMemo,
  useState,
  ReactNode,
  CSSProperties,
} from 'react';
import classNames from './classNames';
import { useBulmaClasses, BulmaClassesProps } from './useBulmaClasses';
import { validGaps, validRadii, type BulmaGapStep } from './bulmaClassHelpers';
import { isDev, warnOnce } from './devWarnings';
import { useClassPrefix } from './Config';
import {
  releaseSchemeAttributes,
  themeAttributeNames,
  writeSchemeAttribute,
} from './themeAttributes';
import { useClientLayoutEffect } from './useClientLayoutEffect';
import type { ThemePreset } from '../themes';

// --- Bulma v1 CSS variables Theme sets (originally generated from
// CSSVAR_KEYS), in two lists by where Bulma declares them ---

/**
 * Variables a value set on an ancestor reaches. Bulma declares them on
 * `:root` (or a theme scope), or on no component in its plain state, so the
 * value Theme writes on its wrapper or at `:root` is the one the components
 * under it use.
 */
const bulmaGlobalVars = [
  // scheme
  '--bulma-scheme-h',
  '--bulma-scheme-s',
  '--bulma-scheme-main',
  '--bulma-scheme-main-bis',
  '--bulma-scheme-main-ter',
  '--bulma-scheme-invert',
  '--bulma-scheme-invert-bis',
  '--bulma-scheme-invert-ter',
  '--bulma-light-l',
  '--bulma-light-invert-l',
  '--bulma-dark-l',
  '--bulma-dark-invert-l',
  '--bulma-soft-l',
  '--bulma-bold-l',
  '--bulma-soft-invert-l',
  '--bulma-bold-invert-l',
  '--bulma-hover-background-l-delta',
  '--bulma-active-background-l-delta',
  '--bulma-hover-border-l-delta',
  '--bulma-active-border-l-delta',
  '--bulma-hover-color-l-delta',
  '--bulma-active-color-l-delta',
  '--bulma-hover-shadow-a-delta',
  '--bulma-active-shadow-a-delta',
  // colors
  '--bulma-primary-h',
  '--bulma-primary-s',
  '--bulma-primary-l',
  '--bulma-link-h',
  '--bulma-link-s',
  '--bulma-link-l',
  '--bulma-info-h',
  '--bulma-info-s',
  '--bulma-info-l',
  '--bulma-success-h',
  '--bulma-success-s',
  '--bulma-success-l',
  '--bulma-warning-h',
  '--bulma-warning-s',
  '--bulma-warning-l',
  '--bulma-danger-h',
  '--bulma-danger-s',
  '--bulma-danger-l',
  // the lightness of each color's label on a solid surface, and of its text
  // on the page, which Bulma's Sass build picks for contrast with the color
  // it was built with, so a new trio does not move them
  '--bulma-primary-invert-l',
  '--bulma-primary-on-scheme-l',
  '--bulma-link-invert-l',
  '--bulma-link-on-scheme-l',
  '--bulma-info-invert-l',
  '--bulma-info-on-scheme-l',
  '--bulma-success-invert-l',
  '--bulma-success-on-scheme-l',
  '--bulma-warning-invert-l',
  '--bulma-warning-on-scheme-l',
  '--bulma-danger-invert-l',
  '--bulma-danger-on-scheme-l',
  // shadow (the upstream token .box/.card/.dropdown/.panel derive their own
  // shadow variables from; overriding it from an ancestor is the route that
  // cascades, since those selectors re-declare their derived var on
  // themselves)
  '--bulma-shadow-h',
  '--bulma-shadow-s',
  '--bulma-shadow-l',
  '--bulma-shadow',
  // typography
  '--bulma-family-primary',
  '--bulma-family-secondary',
  '--bulma-family-code',
  '--bulma-size-small',
  '--bulma-size-normal',
  '--bulma-size-medium',
  '--bulma-size-large',
  '--bulma-weight-light',
  '--bulma-weight-normal',
  '--bulma-weight-medium',
  '--bulma-weight-semibold',
  '--bulma-weight-bold',
  '--bulma-weight-extrabold',
  // other
  '--bulma-block-spacing',
  '--bulma-duration',
  '--bulma-easing',
  '--bulma-radius-small',
  '--bulma-radius',
  '--bulma-radius-medium',
  '--bulma-radius-large',
  '--bulma-radius-rounded',
  '--bulma-speed',
  '--bulma-arrow-color',
  '--bulma-loading-color',
  '--bulma-burger-h',
  '--bulma-burger-s',
  '--bulma-burger-l',
  '--bulma-burger-border-radius',
  '--bulma-burger-gap',
  '--bulma-burger-item-height',
  '--bulma-burger-item-width',
  // generic
  '--bulma-body-background-color',
  '--bulma-body-size',
  '--bulma-body-min-width',
  '--bulma-body-rendering',
  '--bulma-body-family',
  '--bulma-body-overflow-x',
  '--bulma-body-overflow-y',
  '--bulma-body-color',
  '--bulma-body-font-size',
  '--bulma-body-weight',
  '--bulma-body-line-height',
  '--bulma-code-family',
  '--bulma-code-padding',
  '--bulma-code-weight',
  '--bulma-code-size',
  '--bulma-small-font-size',
  '--bulma-hr-background-color',
  '--bulma-hr-height',
  '--bulma-hr-margin',
  '--bulma-strong-color',
  '--bulma-strong-weight',
  '--bulma-pre-font-size',
  '--bulma-pre-padding',
  '--bulma-pre-code-font-size',
  // skeleton
  '--bulma-skeleton-background',
  '--bulma-skeleton-radius',
  '--bulma-skeleton-block-min-height',
  '--bulma-skeleton-lines-gap',
  '--bulma-skeleton-line-height',
  // control
  '--bulma-control-radius',
  '--bulma-control-radius-small',
  '--bulma-control-border-width',
  '--bulma-control-height',
  '--bulma-control-line-height',
  '--bulma-control-padding-vertical',
  '--bulma-control-padding-horizontal',
  '--bulma-control-size',
  '--bulma-control-focus-shadow-l',
  // columns
  '--bulma-column-gap',
  // grid
  '--bulma-grid-cell-column-start',
] as const;

/**
 * Variables Bulma declares on the component's own element, such as
 * `--bulma-card-radius` on `.card`. An element that declares a variable uses
 * its own value whatever its ancestors set, so a value Theme writes for one
 * of these, on its wrapper or at `:root`, never reaches the component.
 *
 * They stay in `BulmaVars`, and so stay valid `bulmaVars` keys and variable
 * props, because taking a key out would be a breaking change. Setting one
 * warns in development instead; see `warnComponentVars`.
 *
 * `scripts/css-var-scopes.test.mjs` holds this split to Bulma's compiled
 * stylesheet in both directions, so a Bulma upgrade that moves a variable
 * fails there.
 */
const bulmaComponentVars = [
  // breadcrumb
  '--bulma-breadcrumb-item-color',
  '--bulma-breadcrumb-item-hover-color',
  '--bulma-breadcrumb-item-active-color',
  '--bulma-breadcrumb-item-padding-vertical',
  '--bulma-breadcrumb-item-padding-horizontal',
  '--bulma-breadcrumb-item-separator-color',
  // card
  '--bulma-card-color',
  '--bulma-card-background-color',
  '--bulma-card-shadow',
  '--bulma-card-radius',
  '--bulma-card-header-background-color',
  '--bulma-card-header-color',
  '--bulma-card-header-padding',
  '--bulma-card-header-shadow',
  '--bulma-card-header-weight',
  '--bulma-card-content-background-color',
  '--bulma-card-content-padding',
  '--bulma-card-footer-background-color',
  '--bulma-card-footer-border-top',
  '--bulma-card-footer-padding',
  '--bulma-card-media-margin',
  // dropdown
  '--bulma-dropdown-menu-min-width',
  '--bulma-dropdown-content-background-color',
  '--bulma-dropdown-content-offset',
  '--bulma-dropdown-content-padding-bottom',
  '--bulma-dropdown-content-padding-top',
  '--bulma-dropdown-content-radius',
  '--bulma-dropdown-content-shadow',
  '--bulma-dropdown-content-z',
  '--bulma-dropdown-item-h',
  '--bulma-dropdown-item-s',
  '--bulma-dropdown-item-l',
  '--bulma-dropdown-item-background-l',
  '--bulma-dropdown-item-background-l-delta',
  '--bulma-dropdown-item-hover-background-l-delta',
  '--bulma-dropdown-item-active-background-l-delta',
  '--bulma-dropdown-item-color-l',
  '--bulma-dropdown-item-selected-h',
  '--bulma-dropdown-item-selected-s',
  '--bulma-dropdown-item-selected-l',
  '--bulma-dropdown-item-selected-background-l',
  '--bulma-dropdown-item-selected-color-l',
  '--bulma-dropdown-divider-background-color',
  // menu
  '--bulma-menu-item-h',
  '--bulma-menu-item-s',
  '--bulma-menu-item-l',
  '--bulma-menu-item-background-l',
  '--bulma-menu-item-background-l-delta',
  '--bulma-menu-item-hover-background-l-delta',
  '--bulma-menu-item-active-background-l-delta',
  '--bulma-menu-item-color-l',
  '--bulma-menu-item-radius',
  '--bulma-menu-item-selected-h',
  '--bulma-menu-item-selected-s',
  '--bulma-menu-item-selected-l',
  '--bulma-menu-item-selected-background-l',
  '--bulma-menu-item-selected-color-l',
  '--bulma-menu-list-border-left',
  '--bulma-menu-list-line-height',
  '--bulma-menu-list-link-padding',
  '--bulma-menu-nested-list-margin',
  '--bulma-menu-nested-list-padding-left',
  '--bulma-menu-label-color',
  '--bulma-menu-label-font-size',
  '--bulma-menu-label-letter-spacing',
  '--bulma-menu-label-spacing',
  // message
  '--bulma-message-h',
  '--bulma-message-s',
  '--bulma-message-background-l',
  '--bulma-message-border-l',
  '--bulma-message-border-l-delta',
  '--bulma-message-border-style',
  '--bulma-message-border-width',
  '--bulma-message-color-l',
  '--bulma-message-radius',
  '--bulma-message-header-weight',
  '--bulma-message-header-padding',
  '--bulma-message-header-radius',
  '--bulma-message-header-body-border-width',
  '--bulma-message-header-background-l',
  '--bulma-message-header-color-l',
  '--bulma-message-body-border-width',
  '--bulma-message-body-color',
  '--bulma-message-body-padding',
  '--bulma-message-body-radius',
  '--bulma-message-body-pre-code-background-color',
  // modal
  '--bulma-modal-z',
  '--bulma-modal-background-background-color',
  '--bulma-modal-content-width',
  '--bulma-modal-content-margin-mobile',
  '--bulma-modal-content-spacing-mobile',
  '--bulma-modal-content-spacing-tablet',
  '--bulma-modal-close-dimensions',
  '--bulma-modal-close-right',
  '--bulma-modal-close-top',
  '--bulma-modal-card-spacing',
  '--bulma-modal-card-head-background-color',
  '--bulma-modal-card-head-padding',
  '--bulma-modal-card-head-radius',
  '--bulma-modal-card-title-color',
  '--bulma-modal-card-title-line-height',
  '--bulma-modal-card-title-size',
  '--bulma-modal-card-foot-background-color',
  '--bulma-modal-card-foot-radius',
  '--bulma-modal-card-body-background-color',
  '--bulma-modal-card-body-padding',
  // navbar
  '--bulma-navbar-h',
  '--bulma-navbar-s',
  '--bulma-navbar-l',
  '--bulma-navbar-background-color',
  '--bulma-navbar-box-shadow-size',
  '--bulma-navbar-box-shadow-color',
  '--bulma-navbar-padding-vertical',
  '--bulma-navbar-padding-horizontal',
  '--bulma-navbar-z',
  '--bulma-navbar-fixed-z',
  '--bulma-navbar-item-background-a',
  '--bulma-navbar-item-background-l',
  '--bulma-navbar-item-background-l-delta',
  '--bulma-navbar-item-hover-background-l-delta',
  '--bulma-navbar-item-active-background-l-delta',
  '--bulma-navbar-item-color-l',
  '--bulma-navbar-item-selected-h',
  '--bulma-navbar-item-selected-s',
  '--bulma-navbar-item-selected-l',
  '--bulma-navbar-item-selected-background-l',
  '--bulma-navbar-item-selected-color-l',
  '--bulma-navbar-item-img-max-height',
  '--bulma-navbar-burger-color',
  '--bulma-navbar-tab-hover-background-color',
  '--bulma-navbar-tab-hover-border-bottom-color',
  '--bulma-navbar-tab-active-color',
  '--bulma-navbar-tab-active-background-color',
  '--bulma-navbar-tab-active-border-bottom-color',
  '--bulma-navbar-tab-active-border-bottom-style',
  '--bulma-navbar-tab-active-border-bottom-width',
  '--bulma-navbar-dropdown-background-color',
  '--bulma-navbar-dropdown-border-l',
  '--bulma-navbar-dropdown-border-color',
  '--bulma-navbar-dropdown-border-style',
  '--bulma-navbar-dropdown-border-width',
  '--bulma-navbar-dropdown-offset',
  '--bulma-navbar-dropdown-arrow',
  '--bulma-navbar-dropdown-radius',
  '--bulma-navbar-dropdown-z',
  '--bulma-navbar-dropdown-boxed-radius',
  '--bulma-navbar-dropdown-boxed-shadow',
  '--bulma-navbar-dropdown-item-h',
  '--bulma-navbar-dropdown-item-s',
  '--bulma-navbar-dropdown-item-l',
  '--bulma-navbar-dropdown-item-background-l',
  '--bulma-navbar-dropdown-item-color-l',
  '--bulma-navbar-divider-background-l',
  '--bulma-navbar-divider-height',
  '--bulma-navbar-bottom-box-shadow-size',
  // pagination
  '--bulma-pagination-margin',
  '--bulma-pagination-min-width',
  '--bulma-pagination-item-h',
  '--bulma-pagination-item-s',
  '--bulma-pagination-item-l',
  '--bulma-pagination-item-background-l-delta',
  '--bulma-pagination-item-hover-background-l-delta',
  '--bulma-pagination-item-active-background-l-delta',
  '--bulma-pagination-item-border-style',
  '--bulma-pagination-item-border-width',
  '--bulma-pagination-item-border-l',
  '--bulma-pagination-item-border-l-delta',
  '--bulma-pagination-item-hover-border-l-delta',
  '--bulma-pagination-item-active-border-l-delta',
  '--bulma-pagination-item-focus-border-l-delta',
  '--bulma-pagination-item-color-l',
  '--bulma-pagination-item-font-size',
  '--bulma-pagination-item-margin',
  '--bulma-pagination-item-padding-left',
  '--bulma-pagination-item-padding-right',
  '--bulma-pagination-item-outer-shadow-h',
  '--bulma-pagination-item-outer-shadow-s',
  '--bulma-pagination-item-outer-shadow-l',
  '--bulma-pagination-item-outer-shadow-a',
  '--bulma-pagination-nav-padding-left',
  '--bulma-pagination-nav-padding-right',
  '--bulma-pagination-disabled-color',
  '--bulma-pagination-disabled-background-color',
  '--bulma-pagination-disabled-border-color',
  '--bulma-pagination-current-color',
  '--bulma-pagination-current-background-color',
  '--bulma-pagination-current-border-color',
  '--bulma-pagination-ellipsis-color',
  '--bulma-pagination-shadow-inset',
  '--bulma-pagination-selected-item-h',
  '--bulma-pagination-selected-item-s',
  '--bulma-pagination-selected-item-l',
  '--bulma-pagination-selected-item-background-l',
  '--bulma-pagination-selected-item-border-l',
  '--bulma-pagination-selected-item-color-l',
  // panel
  '--bulma-panel-margin',
  '--bulma-panel-item-border',
  '--bulma-panel-radius',
  '--bulma-panel-shadow',
  '--bulma-panel-heading-line-height',
  '--bulma-panel-heading-padding',
  '--bulma-panel-heading-radius',
  '--bulma-panel-heading-size',
  '--bulma-panel-heading-weight',
  '--bulma-panel-tabs-font-size',
  '--bulma-panel-tab-border-bottom-color',
  '--bulma-panel-tab-border-bottom-style',
  '--bulma-panel-tab-border-bottom-width',
  '--bulma-panel-tab-active-color',
  '--bulma-panel-list-item-color',
  '--bulma-panel-list-item-hover-color',
  '--bulma-panel-block-color',
  '--bulma-panel-block-hover-background-color',
  '--bulma-panel-block-active-border-left-color',
  '--bulma-panel-block-active-color',
  '--bulma-panel-block-active-icon-color',
  '--bulma-panel-icon-color',
  // tabs
  '--bulma-tabs-border-bottom-color',
  '--bulma-tabs-border-bottom-style',
  '--bulma-tabs-border-bottom-width',
  '--bulma-tabs-link-color',
  '--bulma-tabs-link-hover-border-bottom-color',
  '--bulma-tabs-link-hover-color',
  '--bulma-tabs-link-active-border-bottom-color',
  '--bulma-tabs-link-active-color',
  '--bulma-tabs-link-padding',
  '--bulma-tabs-boxed-link-radius',
  '--bulma-tabs-boxed-link-hover-background-color',
  '--bulma-tabs-boxed-link-hover-border-bottom-color',
  '--bulma-tabs-boxed-link-active-background-color',
  '--bulma-tabs-boxed-link-active-border-color',
  '--bulma-tabs-boxed-link-active-border-bottom-color',
  '--bulma-tabs-toggle-link-border-color',
  '--bulma-tabs-toggle-link-border-style',
  '--bulma-tabs-toggle-link-border-width',
  '--bulma-tabs-toggle-link-hover-background-color',
  '--bulma-tabs-toggle-link-hover-border-color',
  '--bulma-tabs-toggle-link-radius',
  '--bulma-tabs-toggle-link-active-background-color',
  '--bulma-tabs-toggle-link-active-border-color',
  '--bulma-tabs-toggle-link-active-color',
  // box
  '--bulma-box-background-color',
  '--bulma-box-color',
  '--bulma-box-radius',
  '--bulma-box-shadow',
  '--bulma-box-padding',
  '--bulma-box-link-hover-shadow',
  '--bulma-box-link-active-shadow',
  // content
  '--bulma-content-heading-color',
  '--bulma-content-heading-weight',
  '--bulma-content-heading-line-height',
  '--bulma-content-block-margin-bottom',
  '--bulma-content-blockquote-background-color',
  '--bulma-content-blockquote-border-left',
  '--bulma-content-blockquote-padding',
  '--bulma-content-pre-padding',
  '--bulma-content-table-cell-border',
  '--bulma-content-table-cell-border-width',
  '--bulma-content-table-cell-padding',
  '--bulma-content-table-cell-heading-color',
  '--bulma-content-table-head-cell-border-width',
  '--bulma-content-table-head-cell-color',
  '--bulma-content-table-body-last-row-cell-border-bottom-width',
  '--bulma-content-table-foot-cell-border-width',
  '--bulma-content-table-foot-cell-color',
  // delete
  '--bulma-delete-dimensions',
  '--bulma-delete-background-l',
  '--bulma-delete-background-alpha',
  '--bulma-delete-color',
  // icon
  '--bulma-icon-dimensions',
  '--bulma-icon-dimensions-small',
  '--bulma-icon-dimensions-medium',
  '--bulma-icon-dimensions-large',
  '--bulma-icon-text-spacing',
  // notification
  '--bulma-notification-h',
  '--bulma-notification-s',
  '--bulma-notification-background-l',
  '--bulma-notification-color-l',
  '--bulma-notification-code-background-color',
  '--bulma-notification-radius',
  '--bulma-notification-padding',
  // progress
  '--bulma-progress-border-radius',
  '--bulma-progress-bar-background-color',
  '--bulma-progress-value-background-color',
  '--bulma-progress-indeterminate-duration',
  // table
  '--bulma-table-color',
  '--bulma-table-background-color',
  '--bulma-table-cell-border-color',
  '--bulma-table-cell-border-style',
  '--bulma-table-cell-border-width',
  '--bulma-table-cell-padding',
  '--bulma-table-cell-heading-color',
  '--bulma-table-cell-text-align',
  '--bulma-table-head-cell-border-width',
  '--bulma-table-head-cell-color',
  '--bulma-table-foot-cell-border-width',
  '--bulma-table-foot-cell-color',
  '--bulma-table-head-background-color',
  '--bulma-table-body-background-color',
  '--bulma-table-foot-background-color',
  '--bulma-table-row-hover-background-color',
  '--bulma-table-row-active-background-color',
  '--bulma-table-row-active-color',
  '--bulma-table-striped-row-even-background-color',
  '--bulma-table-striped-row-even-hover-background-color',
  // tag
  '--bulma-tag-h',
  '--bulma-tag-s',
  '--bulma-tag-background-l',
  '--bulma-tag-background-l-delta',
  '--bulma-tag-hover-background-l-delta',
  '--bulma-tag-active-background-l-delta',
  '--bulma-tag-color-l',
  '--bulma-tag-radius',
  '--bulma-tag-delete-margin',
  // title
  '--bulma-title-color',
  '--bulma-title-family',
  '--bulma-title-size',
  '--bulma-title-weight',
  '--bulma-title-line-height',
  '--bulma-title-strong-color',
  '--bulma-title-strong-weight',
  '--bulma-title-sub-size',
  '--bulma-title-sup-size',
  '--bulma-subtitle-color',
  '--bulma-subtitle-family',
  '--bulma-subtitle-size',
  '--bulma-subtitle-weight',
  '--bulma-subtitle-line-height',
  '--bulma-subtitle-strong-color',
  '--bulma-subtitle-strong-weight',
  // file
  '--bulma-file-radius',
  '--bulma-file-name-border-color',
  '--bulma-file-name-border-style',
  '--bulma-file-name-border-width',
  '--bulma-file-name-max-width',
  '--bulma-file-h',
  '--bulma-file-s',
  '--bulma-file-background-l',
  '--bulma-file-background-l-delta',
  '--bulma-file-hover-background-l-delta',
  '--bulma-file-active-background-l-delta',
  '--bulma-file-border-l',
  '--bulma-file-border-l-delta',
  '--bulma-file-hover-border-l-delta',
  '--bulma-file-active-border-l-delta',
  '--bulma-file-cta-color-l',
  '--bulma-file-name-color-l',
  '--bulma-file-color-l-delta',
  '--bulma-file-hover-color-l-delta',
  '--bulma-file-active-color-l-delta',
  // input
  '--bulma-input-h',
  '--bulma-input-s',
  '--bulma-input-l',
  '--bulma-input-border-style',
  '--bulma-input-border-l',
  '--bulma-input-border-l-delta',
  '--bulma-input-hover-border-l-delta',
  '--bulma-input-active-border-l-delta',
  '--bulma-input-focus-h',
  '--bulma-input-focus-s',
  '--bulma-input-focus-l',
  '--bulma-input-focus-shadow-size',
  '--bulma-input-focus-shadow-alpha',
  '--bulma-input-color-l',
  '--bulma-input-background-l',
  '--bulma-input-background-l-delta',
  '--bulma-input-height',
  '--bulma-input-shadow',
  '--bulma-input-placeholder-color',
  '--bulma-input-disabled-color',
  '--bulma-input-disabled-background-color',
  '--bulma-input-disabled-border-color',
  '--bulma-input-disabled-placeholder-color',
  '--bulma-input-arrow',
  '--bulma-input-icon-color',
  '--bulma-input-icon-hover-color',
  '--bulma-input-icon-focus-color',
  '--bulma-input-radius',
  // grid
  '--bulma-grid-gap',
  '--bulma-grid-column-count',
  '--bulma-grid-column-min',
  '--bulma-grid-cell-column-span',
  // footer
  '--bulma-footer-background-color',
  '--bulma-footer-color',
  '--bulma-footer-padding',
  // hero
  '--bulma-hero-body-padding',
  '--bulma-hero-body-padding-tablet',
  '--bulma-hero-body-padding-small',
  '--bulma-hero-body-padding-medium',
  '--bulma-hero-body-padding-large',
  // media
  '--bulma-media-border-color',
  '--bulma-media-border-size',
  '--bulma-media-spacing',
  '--bulma-media-spacing-large',
  '--bulma-media-content-spacing',
  '--bulma-media-level-1-spacing',
  '--bulma-media-level-1-content-spacing',
  '--bulma-media-level-2-spacing',
  // section
  '--bulma-section-padding',
  '--bulma-section-padding-desktop',
  '--bulma-section-padding-medium',
  '--bulma-section-padding-large',
] as const;

/** Every Bulma CSS variable Theme accepts: the two lists above. */
const bulmaCssVars = [...bulmaGlobalVars, ...bulmaComponentVars] as const;

/** A single Bulma CSS variable key from the `bulmaCssVars` tuple. */
type BulmaVarKey = (typeof bulmaCssVars)[number];

/**
 * The keys Bulma gives a value of its own in each scheme: the lightness of a
 * color's text on the page, which has to read on a light page and on a dark
 * one.
 */
type BulmaOnSchemeKey = Extract<BulmaVarKey, `--bulma-${string}-on-scheme-l`>;

/**
 * One value for Bulma's light scheme and one for its dark scheme. A scheme
 * left out keeps the stylesheet's own value.
 */
interface BulmaSchemeValues {
  /** The value in the light scheme. */
  light?: string;
  /** The value in the dark scheme. */
  dark?: string;
}

/**
 * A partial record mapping Bulma CSS variable keys to string values. The
 * on-scheme keys also take one value per scheme.
 */
type BulmaVars = Partial<
  Record<Exclude<BulmaVarKey, BulmaOnSchemeKey>, string>
> &
  Partial<Record<BulmaOnSchemeKey, string | BulmaSchemeValues>>;

/** What Theme writes for one variable: a string, or a value per scheme. */
type BulmaVarValue = string | BulmaSchemeValues;

/**
 * Convert a Bulma CSS variable name to a camelCase prop name.
 * @param {string} varName - CSS variable name (e.g., '--bulma-primary-h').
 * @returns {string} The camelCase prop name (e.g., 'primaryH').
 */
function cssVarToProp(varName: string): string {
  return varName
    .replace(/^--bulma-/, '')
    .split('-')
    .map((part, i) =>
      i === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)
    )
    .join('');
}

/**
 * Prop names `cssVarToProp` would mint that are already helper props:
 * `--bulma-shadow` becomes `shadow`, `--bulma-radius` becomes `radius` and
 * `--bulma-column-gap` becomes `columnGap`. They stay out of
 * `bulmaVarPropMap`, so on Theme each is the helper prop it is on other
 * components, and every one of those variables is still reachable through
 * `bulmaVars`.
 *
 * `radius` was missed here once and set `--bulma-radius` while typed as the
 * helper (#694). It still writes that variable, so what it did then keeps
 * working; see `themeRadiusVar`. `columnGap` joined when the gap helpers
 * became shared helper props, and keeps its old variable route the same way;
 * see `themeColumnGapVar`.
 */
const helperPropNames: readonly string[] = ['shadow', 'radius', 'columnGap'];

/**
 * Mapping of camelCase prop names to their Bulma CSS variable counterparts,
 * minus the `helperPropNames` above.
 */
const bulmaVarPropMap = Object.fromEntries(
  bulmaCssVars
    .map(cssVar => [cssVarToProp(cssVar), cssVar])
    .filter(([prop]) => !helperPropNames.includes(prop))
) as Record<string, string>;

/**
 * What each helper value of `radius` writes to `--bulma-radius` on a Theme,
 * alongside its class.
 *
 * Before #694, `radius="radiusless"` wrote `--bulma-radius: radiusless`. That
 * is not a length, and a declaration reading an invalid variable falls back
 * to its property's initial value, which for a border radius is 0. So
 * everything inside the Theme that takes its radius from that variable lost
 * it, and under `isRoot` so did everything on the page that does. Writing a
 * real 0 keeps what
 * people see and makes it valid CSS. Keyed by the helper values, so adding
 * one means saying what it writes.
 *
 * The sizes write nothing and only add their class. Their classes read the
 * radius variables, so `normal` would point `--bulma-radius` at itself, which
 * is invalid and computes to 0, and `rounded` would turn every control inside
 * the Theme into a pill.
 */
const radiusHelperVars: Record<
  (typeof validRadii)[number],
  string | undefined
> = {
  radiusless: '0',
  small: undefined,
  normal: undefined,
  large: undefined,
  rounded: undefined,
};

/**
 * What `radius` writes to `--bulma-radius` on a Theme, or `undefined` when it
 * writes nothing.
 *
 * A helper value writes its `radiusHelperVars` entry. Any other non-empty
 * string is written as given: before #694 every `radius` on Theme set the
 * variable whatever its type said, and a JavaScript caller passing a length
 * got the radius it asked for. That keeps working so nothing breaks, but the
 * type rejects it, so it warns in development and points at `bulmaVars`.
 *
 * Only a string writes anything, because only a string ever set the variable
 * to something usable: an empty value or zero was dropped, and a boolean or
 * any other bare number is not a length. The helper ignores those too, the
 * way it does on other components.
 */
const themeRadiusVar = (radius: unknown): string | undefined => {
  if (typeof radius !== 'string' || radius === '') {
    return undefined;
  }
  if ((validRadii as readonly string[]).includes(radius)) {
    return radiusHelperVars[radius as keyof typeof radiusHelperVars];
  }
  warnOnce(
    'Theme:radius-variable',
    `[bestax-bulma] <Theme radius="${radius}">: setting --bulma-radius ` +
      'through the radius prop is deprecated and will stop working in a ' +
      'future major version. On Theme, as on other components, radius ' +
      `is the border radius helper ("${validRadii.join('", "')}"). Set the variable with ` +
      `bulmaVars={{ '--bulma-radius': '${radius}' }} instead.`
  );
  return radius;
};

/**
 * What `columnGap` writes to `--bulma-column-gap` on a Theme, or `undefined`
 * when it writes nothing.
 *
 * Until the gap helpers were shared helper props, `columnGap` on Theme was
 * the camelCase prop Theme mints for `--bulma-column-gap`. It was never in
 * `ThemeProps`, so only untyped code reached it, but that code got the
 * columns gutter it asked for. It is the column gap helper now, as on every
 * other component, so a gap step goes to the helper and writes nothing here.
 * Any other non-empty string is still written as given, so a length such as
 * `'1rem'` keeps working, with a development warning pointing at `bulmaVars`.
 *
 * Only a string writes anything, for the reason `themeRadiusVar` gives: a
 * number or a boolean was never a usable length.
 */
const themeColumnGapVar = (columnGap: unknown): string | undefined => {
  if (typeof columnGap !== 'string' || columnGap === '') {
    return undefined;
  }
  if ((validGaps as readonly string[]).includes(columnGap)) {
    return undefined;
  }
  warnOnce(
    'Theme:column-gap-variable',
    `[bestax-bulma] <Theme columnGap="${columnGap}">: setting ` +
      '--bulma-column-gap through the columnGap prop is deprecated and will ' +
      'stop working in a future major version. On Theme, as on other ' +
      'components, columnGap is the column gap helper ' +
      `("${validGaps.join('", "')}"). Set the variable with ` +
      `bulmaVars={{ '--bulma-column-gap': '${columnGap}' }} instead.`
  );
  return columnGap;
};

/**
 * `bulmaComponentVars` as a lookup, built by `warnComponentVars` the first
 * time it is needed.
 */
let componentVarKeys: ReadonlySet<string> | undefined;

/**
 * Warn in development when a Theme is given variables Bulma declares on the
 * component itself (`bulmaComponentVars`), whether through `bulmaVars` or a
 * variable prop such as `cardRadius`. Theme writes them where they can never
 * win, so nothing changes on the page, and saying so is the only way to find
 * out short of reading Bulma's stylesheet.
 *
 * Keyed by the set of variables, so a Theme that keeps passing the same ones
 * warns once, and a different set warns again. An empty value writes nothing,
 * so it is not reported.
 *
 * All of this is development-only, so it returns before doing anything in
 * production, and it builds its lookup on the first development call rather
 * than when the module loads.
 */
const warnComponentVars = (vars: Readonly<Record<string, unknown>>): void => {
  if (!isDev()) {
    return;
  }
  const keys = (componentVarKeys ??= new Set<string>(bulmaComponentVars));
  const inert = Object.entries(vars)
    .filter(([key, value]) => value && keys.has(key))
    .map(([key]) => key)
    .sort();
  if (inert.length === 0) {
    return;
  }
  const one = inert.length === 1;
  warnOnce(
    `Theme:component-vars:${inert.join(',')}`,
    `[bestax-bulma] <Theme>: Bulma declares ${inert.join(', ')} on the ` +
      `component itself, so a value set on Theme never reaches ` +
      `${one ? 'it' : 'them'}. Set ${one ? 'it' : 'them'} on that ` +
      'component instead, with className or style, or through Sass.'
  );
};

/** The one `<style>` element every `isRoot` Theme writes into. */
const ROOT_STYLE_ID = 'bestax-bulma-theme-vars';

/**
 * The `:root` rules of every mounted `isRoot` Theme that has any, keyed by the
 * Theme's render order.
 *
 * Root Themes share one `<style>` element, so each keeps its rules here and
 * the element is rebuilt from all of them whenever one mounts, changes or
 * unmounts. Before this each Theme overwrote the element with only its own
 * rules, and the first to unmount removed it for all of them (#736).
 *
 * The key is a number each Theme takes when it first renders. React renders a
 * parent before its children and an earlier sibling before a later one, so an
 * inner or later-mounted root Theme sorts later, comes later in the
 * stylesheet, and wins a variable two of them set, as an inner scoped Theme
 * does. Effects would give the wrong answer for nesting: React runs a child's
 * effects before its parent's. Only the relative order matters, so a number
 * skipped by StrictMode calling the initializer twice, or by a render React
 * throws away, is harmless. The key never changes, so an update keeps its
 * place and re-rendering one Theme never changes which one wins.
 */
const rootThemeRules = new Map<number, string>();
let nextRootOrder = 0;

/**
 * Write every registered root Theme's rules into the shared element, creating
 * it when needed and removing it once no Theme has any rules left.
 */
const renderRootThemeRules = (): void => {
  let element = document.getElementById(ROOT_STYLE_ID);
  if (rootThemeRules.size === 0) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('style');
    element.id = ROOT_STYLE_ID;
    document.head.appendChild(element);
  }
  element.textContent = [...rootThemeRules]
    .sort(([a], [b]) => a - b)
    .map(([, rules]) => rules)
    .join('\n');
};

/**
 * Record one Theme's `:root` rules, where an empty string means it has none,
 * and rebuild the shared element if that changed anything. A Theme with no
 * rules never touches the element, which is what it did before the registry
 * too.
 */
const setRootThemeRules = (order: number, rules: string): void => {
  if ((rootThemeRules.get(order) ?? '') === rules) {
    return;
  }
  if (rules) {
    rootThemeRules.set(order, rules);
  } else {
    rootThemeRules.delete(order);
  }
  renderRootThemeRules();
};

/** The one `<style>` element the page's ready-made theme is written into. */
const PRESET_STYLE_ID = 'bestax-bulma-theme-preset';

/**
 * The stylesheet of every mounted Theme with a `preset`, keyed by render order
 * as `rootThemeRules` is. A page has one look, and two themes' rules on it
 * would mix into neither, so only the last one's is written.
 */
const presetStyles = new Map<number, string>();

/**
 * Record one Theme's `preset` stylesheet, where an empty string means it has
 * none, and write the one that wins. The element sits before the root Themes'
 * own, so the variables they set apply on top of it whichever came first.
 */
const setPresetStyles = (order: number, css: string): void => {
  if ((presetStyles.get(order) ?? '') === css) {
    return;
  }
  if (css) {
    presetStyles.set(order, css);
  } else {
    presetStyles.delete(order);
  }
  let element = document.getElementById(PRESET_STYLE_ID);
  if (presetStyles.size === 0) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('style');
    element.id = PRESET_STYLE_ID;
    document.head.insertBefore(
      element,
      document.head.querySelector(`#${ROOT_STYLE_ID}`)
    );
  }
  element.textContent = presetStyles.get(
    Math.max(...presetStyles.keys())
  ) as string;
};

/** A value given per scheme, rather than as one string. */
const isSchemeValues = (value: unknown): value is BulmaSchemeValues =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The class prefix, or '' for one a selector can't hold as it stands. */
const selectorPrefix = (classPrefix: string) =>
  /^[A-Za-z_][\w-]*$/.test(classPrefix) ? classPrefix : '';

/**
 * What a stylesheet is read by: a comment or a string, whole, and what opens
 * or closes a rule or ends a statement. One that is never closed runs to the
 * end (of its line, for a string), as it does in a browser.
 */
const CSS_TOKEN =
  /(\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\n]|\\[\s\S])*"?|'(?:[^'\\\n]|\\[\s\S])*'?|[{};])/;

/**
 * A `preset`'s stylesheet for a build with the class prefix, which its
 * classes and Bulma's scheme attribute both take. Only selectors change: a
 * comment, a declaration, such as one with a `url()`, a quoted attribute value
 * and a cascade layer's name can hold a dot and a letter too.
 */
const presetCss = (css: string, classPrefix: string): string => {
  const prefix = selectorPrefix(classPrefix);
  if (!prefix) {
    return css;
  }
  // `split` keeps each token, at the odd places, between the plain text.
  const parts = css.split(CSS_TOKEN);
  let start = 0;
  for (let i = 1; i < parts.length; i += 2) {
    if (!/^[{};]$/.test(parts[i])) continue;
    // What stands before a `{` is a rule's selectors, or an at-rule's words.
    if (parts[i] === '{') {
      const words = parts.slice(start, i).filter((_, at) => at % 2 === 0);
      if (!words.join('').trimStart().startsWith('@layer')) {
        for (let at = start; at < i; at += 2) {
          parts[at] = parts[at]
            .replace(/\.(?=[A-Za-z_-])/g, `.${prefix}`)
            .replaceAll('[data-theme', `[data-${prefix}theme`);
        }
      }
    }
    start = i + 1;
  }
  return parts.join('');
};

/**
 * The selector of one of Bulma's schemes, as the stylesheet Theme is used
 * with writes it: `[data-theme=dark], .theme-dark`, or with the class prefix
 * in both names (`[data-bestax-theme=dark], .bestax-theme-dark`) for a
 * prefixed build. A prefix that cannot be written into a selector as it
 * stands gets the plain names, which `colorMode` writes under any prefix.
 */
const schemeSelector = (classPrefix: string, scheme: 'light' | 'dark') => {
  const prefix = selectorPrefix(classPrefix);
  return `[data-${prefix}theme=${scheme}], .${prefix}theme-${scheme}`;
};

/**
 * The `:root` rules for variables given a value per scheme, laid out the
 * way Bulma lays out its own schemes so each value applies exactly where
 * Bulma's would: under the visitor's OS preference, unless the page names
 * the other scheme, and wherever the page names this one, on `<html>` or on
 * an element inside. A scheme with no value gets no rules, which leaves the
 * stylesheet's own value there.
 *
 * Every selector is as specific as `:root` (the guard is in `:where()`), so
 * between Themes, and against a plain `:root` rule, the later one still
 * wins, as it does for every other variable.
 */
const schemeRules = (
  vars: ReadonlyArray<[string, BulmaSchemeValues]>,
  classPrefix: string
): string[] => {
  const other = { light: 'dark', dark: 'light' } as const;
  const body = (scheme: 'light' | 'dark') =>
    vars
      .filter(([, values]) => values[scheme])
      .map(([key, values]) => `${key}: ${values[scheme]};`)
      .join(' ');
  const schemes = (['light', 'dark'] as const)
    .map(scheme => [scheme, body(scheme)] as const)
    .filter(([, declarations]) => declarations);
  // Bulma's order: both preferences, then both names, the dark one last.
  return [
    ...schemes.map(
      ([scheme, declarations]) =>
        `@media (prefers-color-scheme: ${scheme}) { :root:where(:not(` +
        `${schemeSelector(classPrefix, other[scheme])})) { ${declarations} } }`
    ),
    ...schemes.map(
      ([scheme, declarations]) =>
        `${schemeSelector(classPrefix, scheme)} { ${declarations} }`
    ),
  ];
};

export type { ThemePreset };

/**
 * Props for the Theme component.
 */
export interface ThemeProps extends Omit<
  BulmaClassesProps,
  'color' | 'backgroundColor'
> {
  /** The content the theme applies to. */
  children: ReactNode;
  /**
   * Additional CSS classes for the wrapper div. A root Theme (`isRoot`) has no
   * wrapper, so there this does nothing, and says so in development.
   */
  className?: string | undefined;
  /**
   * Inject the variables globally at `:root` instead of scoping them to a
   * wrapper div. Default: false.
   *
   * A root Theme renders its children with no wrapper, so `className` and the
   * helper props, such as `m` or `shadow`, have no element to land on. They
   * do nothing, and say so in development. `radius` and `columnGap` describe
   * what each does at the root.
   *
   * Several root Themes can be mounted at once, and each contributes its own
   * variables. Where two set the same one, the inner or later-mounted Theme
   * wins, as with nested scoped Themes, and unmounting a Theme removes only
   * what it contributed.
   *
   * The variables are written before the browser paints. A server render
   * has none of them, so put what a server-rendered page needs at first
   * paint in CSS.
   */
  isRoot?: boolean;
  /**
   * Set Bulma's light/dark scheme by writing its theme attribute on the
   * document root (`<html>`). This is always global, even on a scoped Theme.
   * `'system'` removes the attribute so Bulma follows the OS
   * `prefers-color-scheme`. Once a `ColorModeToggle`, `ColorModeSwitch` or
   * `useColorMode` has run on the page, `'system'` shows the visitor's choice
   * instead, or a scheme `<html>` pins. Omit to leave the current setting
   * untouched.
   *
   * The attribute is `data-theme`. A stylesheet built with a class prefix
   * reads Bulma's prefixed form instead (`data-bestax-theme` for the
   * `bestax-prefixed` builds), so under a `ConfigProvider` `classPrefix`
   * Theme writes both, and `'system'` or unmounting clears or restores both.
   * If the prefix cannot form an attribute name, `'light'` and `'dark'`
   * write only `data-theme` and warn in development.
   *
   * It is written before the browser paints, but the page can paint before
   * the app's script runs, in the scheme `<html>` already has. Put a fixed
   * scheme on `<html>` in `index.html`, and write a saved choice from an
   * inline `<head>` script, starting `colorMode` from it.
   *
   * To let the visitor pick, use `ColorModeToggle`, `ColorModeSwitch` or
   * `useColorMode`. They save the choice and write the attribute themselves,
   * so leave this off.
   */
  colorMode?: 'light' | 'dark' | 'system';
  /**
   * A ready-made theme for the whole page, in light and dark, imported from
   * `@allxsmith/bestax-bulma/themes`, such as `fennel`. Like `colorMode`, it's
   * always global, even on a scoped Theme. The variables this Theme and any
   * other set apply on top of it. Where several Themes have one, the inner or
   * later-mounted Theme's is the one the page wears.
   *
   * A theme names its fonts but doesn't carry them, so install and import the
   * packages its page on bestax.io lists. Under a `ConfigProvider`
   * `classPrefix` it's written for the prefixed build.
   *
   * It is written before the browser paints, but a server render has none of
   * it, and a Content-Security-Policy that blocks inline styles blocks it. An
   * app with either imports the theme's stylesheet instead
   * (`@allxsmith/bestax-bulma/themes/fennel.css`).
   */
  preset?: ThemePreset | undefined;
  /**
   * Bulma CSS variables to set, by name, such as
   * `{ '--bulma-primary-h': '210' }`. Only Bulma's own variables, the keys
   * the `BulmaVars` type allows, are applied, and an empty value is skipped.
   * Where a variable prop, such as `primaryH`, sets the same variable, the
   * prop wins.
   *
   * Theme writes them on its wrapper, or at `:root` under `isRoot`, so only a
   * variable that inherits from there changes anything. Bulma declares many
   * component variables, such as `--bulma-card-radius` or
   * `--bulma-delete-dimensions`, on the component's own element, and that
   * declaration beats any value set further up. Those keys are accepted but
   * do nothing here, and warn in development. Set them on the component
   * itself, with `className` or `style`, or through Sass. Each component's
   * API page says where Bulma declares its variables.
   *
   * Some global variables Bulma also declares again on one component, which
   * keeps its own value while everything else takes the Theme's. Those do not
   * warn, because the value still reaches the rest of the page.
   *
   * A color's trio leaves its label (`--bulma-<color>-invert-l`) and text
   * (`--bulma-<color>-on-scheme-l`) lightnesses where the stylesheet's build
   * put them, so a new color sets them too. On an `isRoot` Theme the
   * on-scheme keys also take `{ light, dark }`, one value per scheme, which a
   * scoped Theme skips with a warning in development.
   */
  bulmaVars?: BulmaVars;
  /**
   * Border radius helper, as on other components: `radiusless` adds
   * `is-radiusless` to the wrapper div. On a Theme it also sets
   * `--bulma-radius` to 0, so what is inside the Theme loses its radius too.
   * Under `isRoot` there is no wrapper for the class, and the variable is
   * written at `:root`, which squares everything on the page that takes its
   * radius from it.
   *
   * The sizes (`small`, `normal`, `large`, `rounded`) add their
   * `has-radius-<value>` class to the wrapper div and set no variable, so
   * they round the wrapper and leave what is inside it alone. Under `isRoot`
   * there is no wrapper, so they do nothing, and say so in development.
   *
   * To change the radius of what is inside, set the variable through `bulmaVars`
   * (`bulmaVars={{ '--bulma-radius': '6px' }}`). This prop used to write the
   * variable for every value, so any other non-empty string still does, but
   * that route is deprecated and logs a warning in development. A number or
   * a boolean never produced a usable radius that way, and is now ignored as
   * it is on other components.
   */
  radius?: (typeof validRadii)[number];
  /**
   * Column gap helper, as on other components: a gap step adds
   * `is-column-gap-<step>` to the wrapper div, which spaces the wrapper's own
   * children when it is a flex or grid container. Under `isRoot` there is no
   * wrapper, so it does nothing, and says so in development.
   *
   * It does not set `--bulma-column-gap`, the variable `Columns` reads for
   * its gutters; set that through `bulmaVars`
   * (`bulmaVars={{ '--bulma-column-gap': '1rem' }}`). Before `columnGap` was
   * a helper prop, untyped JavaScript could pass it to Theme as that
   * variable. A string that is not a gap step (`'1rem'`) still sets it, but
   * that route is deprecated and logs a warning in development. A gap step
   * does not: `columnGap="0"` used to zero the gutters inside the Theme, and
   * now adds `is-column-gap-0` to the wrapper instead.
   */
  columnGap?: BulmaGapStep;
  // Bulma scheme variables
  /** Base hue for the color scheme, 0 to 360. Sets `--bulma-scheme-h`. */
  schemeH?: string;
  /** Base saturation for the color scheme, as a percentage. Sets `--bulma-scheme-s`. */
  schemeS?: string;
  /** Lightness for light backgrounds. Sets `--bulma-light-l`. */
  lightL?: string;
  /** Inverted lightness for light backgrounds. Sets `--bulma-light-invert-l`. */
  lightInvertL?: string;
  /** Lightness for dark backgrounds. Sets `--bulma-dark-l`. */
  darkL?: string;
  /** Inverted lightness for dark backgrounds. Sets `--bulma-dark-invert-l`. */
  darkInvertL?: string;
  /** Lightness for soft colors. Sets `--bulma-soft-l`. */
  softL?: string;
  /** Lightness for bold colors. Sets `--bulma-bold-l`. */
  boldL?: string;
  /** Inverted lightness for soft colors. Sets `--bulma-soft-invert-l`. */
  softInvertL?: string;
  /** Inverted lightness for bold colors. Sets `--bulma-bold-invert-l`. */
  boldInvertL?: string;
  /** Lightness change of a background on hover. Sets `--bulma-hover-background-l-delta`. */
  hoverBackgroundLDelta?: string;
  /** Lightness change of a background when active. Sets `--bulma-active-background-l-delta`. */
  activeBackgroundLDelta?: string;
  /** Lightness change of a border on hover. Sets `--bulma-hover-border-l-delta`. */
  hoverBorderLDelta?: string;
  /** Lightness change of a border when active. Sets `--bulma-active-border-l-delta`. */
  activeBorderLDelta?: string;
  /** Lightness change of text color on hover. Sets `--bulma-hover-color-l-delta`. */
  hoverColorLDelta?: string;
  /** Lightness change of text color when active. Sets `--bulma-active-color-l-delta`. */
  activeColorLDelta?: string;
  /** Alpha change of a shadow on hover. Sets `--bulma-hover-shadow-a-delta`. */
  hoverShadowADelta?: string;
  /** Alpha change of a shadow when active. Sets `--bulma-active-shadow-a-delta`. */
  activeShadowADelta?: string;
  // Bulma color variables
  /** Primary color hue, 0 to 360. Sets `--bulma-primary-h`. */
  primaryH?: string;
  /** Primary color saturation, as a percentage. Sets `--bulma-primary-s`. */
  primaryS?: string;
  /** Primary color lightness, as a percentage. Sets `--bulma-primary-l`. */
  primaryL?: string;
  /** Link color hue, 0 to 360. Sets `--bulma-link-h`. */
  linkH?: string;
  /** Link color saturation, as a percentage. Sets `--bulma-link-s`. */
  linkS?: string;
  /** Link color lightness, as a percentage. Sets `--bulma-link-l`. */
  linkL?: string;
  /** Info color hue, 0 to 360. Sets `--bulma-info-h`. */
  infoH?: string;
  /** Info color saturation, as a percentage. Sets `--bulma-info-s`. */
  infoS?: string;
  /** Info color lightness, as a percentage. Sets `--bulma-info-l`. */
  infoL?: string;
  /** Success color hue, 0 to 360. Sets `--bulma-success-h`. */
  successH?: string;
  /** Success color saturation, as a percentage. Sets `--bulma-success-s`. */
  successS?: string;
  /** Success color lightness, as a percentage. Sets `--bulma-success-l`. */
  successL?: string;
  /** Warning color hue, 0 to 360. Sets `--bulma-warning-h`. */
  warningH?: string;
  /** Warning color saturation, as a percentage. Sets `--bulma-warning-s`. */
  warningS?: string;
  /** Warning color lightness, as a percentage. Sets `--bulma-warning-l`. */
  warningL?: string;
  /** Danger color hue, 0 to 360. Sets `--bulma-danger-h`. */
  dangerH?: string;
  /** Danger color saturation, as a percentage. Sets `--bulma-danger-s`. */
  dangerS?: string;
  /** Danger color lightness, as a percentage. Sets `--bulma-danger-l`. */
  dangerL?: string;
  // Add other commonly used ones as needed
}

/**
 * Theme component that injects Bulma CSS variables either globally or locally.
 *
 * When `isRoot` is true, variables are injected at `:root`. Otherwise, a wrapping
 * `<div>` scopes the variables to its children.
 *
 * @function
 * @param {ThemeProps} props - Props for the Theme component.
 * @returns {JSX.Element} The theme wrapper or fragment.
 *
 * @example
 * // Local theme scope
 * <Theme primaryH="171" primaryS="100%" primaryL="41%">
 *   <Button color="primary">Themed</Button>
 * </Theme>
 */
export const Theme: React.FC<ThemeProps> = ({
  bulmaVars = {},
  children,
  className,
  isRoot = false,
  colorMode,
  preset,
  radius,
  columnGap,
  ...restProps
}) => {
  const radiusVar = themeRadiusVar(radius);
  const columnGapVar = themeColumnGapVar(columnGap);
  const radiusHelper = (validRadii as readonly unknown[]).includes(radius)
    ? radius
    : undefined;

  // A radius size only adds its class, and a root Theme renders no wrapper to
  // carry one, so on `isRoot` it does nothing at all. Say so, as the other
  // radius routes that do not do what they look like do.
  if (isRoot && radiusHelper && radiusHelperVars[radiusHelper] === undefined) {
    warnOnce(
      'Theme:root-radius-size',
      `[bestax-bulma] <Theme isRoot radius="${radiusHelper}">: a root Theme ` +
        `has no wrapper element for has-radius-${radiusHelper}, and the ` +
        'radius sizes set no variable, so this does nothing. To round one ' +
        `element, put radius="${radiusHelper}" on it. To change the radius ` +
        "across the page, set bulmaVars={{ '--bulma-radius': '…' }} instead."
    );
  }

  // The same for a gap step in `columnGap`, which reads like the columns
  // gutter it once set and, at the root, has no element for its class.
  const columnGapStep =
    typeof columnGap === 'number' ? String(columnGap) : columnGap;
  if (
    isRoot &&
    columnGapStep !== undefined &&
    (validGaps as readonly unknown[]).includes(columnGapStep)
  ) {
    warnOnce(
      'Theme:root-column-gap',
      `[bestax-bulma] <Theme isRoot columnGap="${columnGapStep}">: a root ` +
        `Theme has no wrapper element for is-column-gap-${columnGapStep}, ` +
        'and a gap step sets no variable, so this does nothing. To change ' +
        'the columns gutter across the page, set ' +
        "bulmaVars={{ '--bulma-column-gap': '…' }} instead."
    );
  }

  // Extract Bulma variable props from restProps
  const { bulmaVarProps, otherProps } = useMemo(() => {
    const varProps: Record<string, string | undefined> = {};
    const otherPropsObj: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(restProps)) {
      if (Object.prototype.hasOwnProperty.call(bulmaVarPropMap, key)) {
        varProps[key] = value as string;
      } else {
        otherPropsObj[key] = value;
      }
    }

    return { bulmaVarProps: varProps, otherProps: otherPropsObj };
  }, [restProps]);

  // Everything left in `otherProps` lands on the wrapper div, as a helper
  // class or an attribute, and so does `className`. A root Theme renders no
  // wrapper, so under `isRoot` all of it is dropped. `radius` and `columnGap`
  // are not in `otherProps`; the checks above cover them.
  if (isRoot) {
    const dropped = Object.entries(otherProps)
      .filter(
        ([, value]) => value !== undefined && value !== null && value !== false
      )
      .map(([key]) => key);
    if (className) {
      dropped.unshift('className');
    }
    if (dropped.length > 0) {
      warnOnce(
        'Theme:root-dropped-props',
        `[bestax-bulma] <Theme isRoot>: a root Theme renders no wrapper ` +
          `element, so ${dropped.join(', ')} ` +
          `${dropped.length === 1 ? 'has' : 'have'} nothing to apply to. ` +
          'Put helper props and classes on an element inside the Theme ' +
          'instead.'
      );
    }
  }

  // Use Bulma classes for styling (only when not isRoot). Only a helper value
  // of `radius` reaches the helper; a legacy string went to the variable.
  const { bulmaHelperClasses, rest } = useBulmaClasses({
    ...otherProps,
    radius: radiusHelper,
    columnGap,
  });

  // Merge bulmaVars and individual props, with props taking precedence
  const mergedVars = useMemo(() => {
    const vars: Partial<Record<BulmaVarKey, BulmaVarValue>> = {
      ...bulmaVars,
    };
    for (const [propName, cssVar] of Object.entries(bulmaVarPropMap)) {
      if (bulmaVarProps[propName] !== undefined) {
        vars[cssVar as BulmaVarKey] = bulmaVarProps[propName] as string;
      }
    }
    if (radiusVar !== undefined) {
      vars['--bulma-radius'] = radiusVar;
    }
    if (columnGapVar !== undefined) {
      vars['--bulma-column-gap'] = columnGapVar;
    }
    return vars;
  }, [bulmaVars, bulmaVarProps, radiusVar, columnGapVar]);

  // The variables Theme writes, split by form: a value per scheme, or one
  // value for every scheme. A key Theme does not take, or an empty value, is
  // left out. A plain value is written as given, so a number untyped code
  // passes still works.
  const { plainVars, perSchemeVars } = useMemo(() => {
    const plain: Array<[string, unknown]> = [];
    const perScheme: Array<[string, BulmaSchemeValues]> = [];
    for (const [key, value] of Object.entries(mergedVars)) {
      if (!value || !bulmaCssVars.includes(key as BulmaVarKey)) {
        continue;
      }
      if (isSchemeValues(value)) {
        perScheme.push([key, value]);
      } else {
        plain.push([key, value]);
      }
    }
    return { plainVars: plain, perSchemeVars: perScheme };
  }, [mergedVars]);

  // From an effect rather than the render body, so rendering does none of
  // this work, and a server render none at all. In production it returns
  // at its development check before looking at the variables.
  useEffect(() => {
    warnComponentVars(mergedVars);
  }, [mergedVars]);

  // A scoped Theme writes its variables as an inline style, which has no way
  // to say which scheme a value is for, so it skips a value given per
  // scheme. Say so, since nothing on the page does.
  useEffect(() => {
    if (isRoot || perSchemeVars.length === 0 || !isDev()) {
      return;
    }
    const keys = perSchemeVars.map(([key]) => key).sort();
    warnOnce(
      `Theme:scoped-scheme-values:${keys.join(',')}`,
      `[bestax-bulma] <Theme>: a scoped Theme writes its variables as an ` +
        `inline style, which cannot hold a value per scheme, so ` +
        `${keys.join(', ')} ${keys.length === 1 ? 'is' : 'are'} not set. ` +
        'Give a single string, set the values on an isRoot Theme, or set ' +
        'them in your CSS.'
    );
  }, [isRoot, perSchemeVars]);

  // This Theme's place among the Themes on the page; see `rootThemeRules`
  // and `schemeAttributes`.
  const [rootOrder] = useState(() => nextRootOrder++);

  // Bulma names its scheme attribute after the class prefix a stylesheet was
  // built with (`data-<prefix>theme`), so the prefixed builds read
  // `data-bestax-theme` and never `data-theme`. Its scheme classes take the
  // prefix too (`.bestax-theme-dark`).
  const classPrefix = useClassPrefix();

  // A name in place of the theme, from code TypeScript doesn't check, has no
  // stylesheet in it.
  const presetSource = typeof preset?.css === 'string' ? preset.css : '';
  if (preset && typeof preset.css !== 'string') {
    warnOnce(
      'Theme:preset',
      '[bestax-bulma] <Theme preset>: this takes a theme, not its name, so ' +
        "nothing is applied. Import one: import { fennel } from '@allxsmith/" +
        "bestax-bulma/themes', then pass preset={fennel}."
    );
  }
  const presetStyle = useMemo(
    () => presetCss(presetSource, classPrefix),
    [presetSource, classPrefix]
  );

  // Written before the browser paints and withdrawn on unmount, in two
  // effects for the reasons the root rules below give.
  useClientLayoutEffect(() => {
    setPresetStyles(rootOrder, presetStyle);
  }, [rootOrder, presetStyle]);
  useEffect(() => () => setPresetStyles(rootOrder, ''), [rootOrder]);

  // The `:root` rules this Theme contributes, or '' when it contributes none:
  // one block for the plain values, then the rules for each value given per
  // scheme.
  const rootRules = useMemo(() => {
    if (!isRoot) {
      return '';
    }
    const plain = plainVars.map(([key, value]) => `${key}: ${value};`);
    return [
      ...(plain.length > 0 ? [`:root { ${plain.join(' ')} }`] : []),
      ...schemeRules(perSchemeVars, classPrefix),
    ].join('\n');
  }, [plainVars, perSchemeVars, classPrefix, isRoot]);

  // Inject CSS variables globally at :root level, alongside any other root
  // Themes. Clearing `isRoot` or every variable passes '', which withdraws
  // this Theme's rules. A layout effect, so they are in place before the
  // browser paints what this Theme rendered.
  useClientLayoutEffect(() => {
    setRootThemeRules(rootOrder, rootRules);
  }, [rootOrder, rootRules]);

  // Withdraw them on unmount. Kept apart from the effect above so a change
  // rewrites the shared element in place rather than removing and recreating
  // it between the cleanup and the next run, and passive, so a Theme that a
  // `Suspense` fallback hides keeps its variables meanwhile: React cleans up
  // a hidden tree's layout effects, but not its passive ones.
  useEffect(() => () => setRootThemeRules(rootOrder, ''), [rootOrder]);

  // Toggle Bulma's light/dark scheme by writing the theme attribute on the
  // document root (<html>). This is always global, even on a scoped Theme.
  // Under a class prefix the prefixed attribute is written as well as
  // `data-theme`, so whichever build is loaded sees it; with no prefix only
  // `data-theme` is. `'system'` removes them so Bulma follows the OS
  // preference. Written before the browser paints, and handed back on
  // unmount, for the reasons the two effects above give; `schemeAttributes`
  // keeps the two in step.
  useClientLayoutEffect(() => {
    const names =
      colorMode === undefined ? [] : themeAttributeNames(classPrefix);
    const value =
      colorMode === undefined || colorMode === 'system' ? null : colorMode;
    releaseSchemeAttributes(rootOrder, names);
    for (const name of names) {
      try {
        writeSchemeAttribute(rootOrder, name, value);
      } catch {
        // A class prefix can hold characters an attribute name cannot.
        // `data-theme` is still written, as it was before the prefixed
        // attribute existed, but a sheet built with that prefix keeps its
        // scheme, so say so.
        warnOnce(
          'Theme:color-mode-prefix',
          `[bestax-bulma] <Theme colorMode="${colorMode}">: the class ` +
            `prefix "${classPrefix}" makes ${name} an invalid attribute ` +
            'name, so only data-theme is written, and a stylesheet built ' +
            'with that prefix keeps its scheme.'
        );
      }
    }
  }, [colorMode, classPrefix, rootOrder]);

  // Hand the attributes back on unmount.
  useEffect(() => () => releaseSchemeAttributes(rootOrder), [rootOrder]);

  // For local injection (when isRoot is false), prepare style object for CSS vars
  const style: CSSProperties = useMemo(() => {
    if (isRoot) {
      return {};
    }

    const styleObj: CSSProperties = {};
    for (const [key, value] of plainVars) {
      (styleObj as Record<string, unknown>)[key] = value;
    }
    return styleObj;
  }, [plainVars, isRoot]);

  // Generate combined class names for the wrapper div
  const combinedClassName = useMemo(() => {
    if (isRoot) {
      return '';
    }
    return classNames(className, bulmaHelperClasses);
  }, [className, bulmaHelperClasses, isRoot]);

  return isRoot ? (
    <>{children}</>
  ) : (
    <div className={combinedClassName || undefined} style={style} {...rest}>
      {children}
    </div>
  );
};
