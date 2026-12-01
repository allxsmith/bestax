import React, { useState, useEffect } from 'react';
import * as BestaxBulma from '@allxsmith/bestax-bulma';
import * as BestaxCharts from '@allxsmith/bestax-charts';
import { ProfileCard } from '@site/src/components/SkillExamples';
import SmartTheme from './ShadowTheme';
import { DOCS_ONLY_NAMES, REACT_SCOPE_NAMES } from './sandbox/scope-names.mjs';

/**
 * What a live example can use without importing it.
 *
 * Split into its parts because the StackBlitz and CodeSandbox buttons need to
 * know where each name comes from: library and chart exports and React hooks
 * become imports in the generated project, and a docs-only component cannot
 * go there at all, so an example using one shows no sandbox buttons.
 */

// A name both packages export would reach an example as one of them only,
// and its sandbox could import it from either, so the build stops instead.
const clashes = Object.keys(BestaxCharts).filter(name => name in BestaxBulma);
if (clashes.length > 0) {
  throw new Error(
    `@allxsmith/bestax-charts and @allxsmith/bestax-bulma both export ${clashes.join(', ')}, ` +
      'so a live example cannot use both by name'
  );
}

/** Picks exactly the named values, so a listed name without a value fails here. */
function pick(values, names) {
  return Object.fromEntries(
    names.map(name => {
      if (!(name in values)) {
        throw new Error(
          `${name} is listed in scope-names.mjs but has no value in scope.js`
        );
      }
      return [name, values[name]];
    })
  );
}

const reactScope = pick({ useState, useEffect }, REACT_SCOPE_NAMES);
const docsOnlyScope = pick({ ProfileCard }, DOCS_ONLY_NAMES);

export const reactScopeNames = REACT_SCOPE_NAMES;
export const docsOnlyNames = DOCS_ONLY_NAMES;

export const scope = {
  ...BestaxBulma,
  ...BestaxCharts,
  Theme: SmartTheme, // Override with our smart Theme selector
  ...docsOnlyScope,
  React,
  ...reactScope,
};
