import React, { useState, useEffect } from 'react';
import * as BestaxBulma from '@allxsmith/bestax-bulma';
import * as BestaxCharts from '@allxsmith/bestax-charts';
import * as BestaxAI from '@allxsmith/bestax-ai';
import { ProfileCard } from '@site/src/components/SkillExamples';
import SmartTheme from './ShadowTheme';
import { EXTRA_PACKAGES, exportClashes } from './sandbox/packages.mjs';
import { DOCS_ONLY_NAMES, REACT_SCOPE_NAMES } from './sandbox/scope-names.mjs';

/**
 * What a live example can use without importing it.
 *
 * Split into its parts because the StackBlitz and CodeSandbox buttons need to
 * know where each name comes from: the exports of the library and of each
 * package in EXTRA_PACKAGES, and React hooks, become imports in the generated
 * project, and a docs-only component cannot go there at all, so an example
 * using one shows no sandbox buttons.
 */

/** Each package in EXTRA_PACKAGES, by name, as this bundle imports it. */
const IMPORTED = {
  '@allxsmith/bestax-charts': BestaxCharts,
  '@allxsmith/bestax-ai': BestaxAI,
};

/** Each package's export names, by package name, in EXTRA_PACKAGES' order. */
export const packageExports = Object.fromEntries(
  EXTRA_PACKAGES.map(({ name }) => {
    if (!IMPORTED[name]) {
      throw new Error(
        `${name} is in sandbox/packages.mjs, and scope.js does not import it`
      );
    }
    return [name, Object.keys(IMPORTED[name])];
  })
);

const clashes = exportClashes({
  '@allxsmith/bestax-bulma': Object.keys(BestaxBulma),
  ...packageExports,
});
if (clashes.length > 0) {
  throw new Error(
    `More than one package exports ${clashes.join('; ')}, so a live example ` +
      'could use only one of them by name'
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
  ...Object.assign({}, ...EXTRA_PACKAGES.map(({ name }) => IMPORTED[name])),
  Theme: SmartTheme, // Override with our smart Theme selector
  ...docsOnlyScope,
  React,
  ...reactScope,
};
