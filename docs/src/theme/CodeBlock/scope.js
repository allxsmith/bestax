import React, { useState, useEffect } from 'react';
import * as BestaxBulma from '@allxsmith/bestax-bulma';
import * as BestaxCharts from '@allxsmith/bestax-charts';
import * as BestaxAI from '@allxsmith/bestax-ai';
import * as BestaxForms from '@allxsmith/bestax-forms';
import {
  Area,
  Bar,
  Brush,
  Customized,
  Label,
  LabelList,
  Line,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  Scatter,
} from 'recharts';
import {
  useFieldArray,
  useFormContext,
  useFormState,
  useWatch,
} from 'react-hook-form';
import { z } from 'zod';
import { ProfileCard } from '@site/src/components/SkillExamples';
import SmartTheme from './ShadowTheme';
import {
  EXTRA_PACKAGES,
  exportClashes,
  peerScopeNames,
} from './sandbox/packages.mjs';
import { DOCS_ONLY_NAMES, REACT_SCOPE_NAMES } from './sandbox/scope-names.mjs';

/**
 * What a live example can use without importing it.
 *
 * Split into its parts because the StackBlitz and CodeSandbox buttons need to
 * know where each name comes from: the exports of the library and of each
 * package in EXTRA_PACKAGES, and React hooks, become imports in the generated
 * project, and a docs-only component cannot go there at all, so an example
 * using one shows no sandbox buttons. So do the names a package's `peerNames`
 * take from one of its peers, such as Recharts' `ReferenceLine`.
 */

/** Each package in EXTRA_PACKAGES, by name, as this bundle imports it. */
const IMPORTED = {
  '@allxsmith/bestax-charts': BestaxCharts,
  '@allxsmith/bestax-ai': BestaxAI,
  '@allxsmith/bestax-forms': BestaxForms,
};

/**
 * The values of the names each package's `peerNames` take from a peer, by
 * peer, imported one by one so the bundle keeps only those.
 */
const PEER_VALUES = {
  recharts: {
    Area,
    Bar,
    Brush,
    Customized,
    Label,
    LabelList,
    Line,
    ReferenceArea,
    ReferenceDot,
    ReferenceLine,
    Scatter,
  },
  zod: { z },
  'react-hook-form': { useFieldArray, useFormContext, useFormState, useWatch },
};

/** Picks exactly the named values, so a listed name without a value fails here. */
function pick(values, names, list = 'scope-names.mjs') {
  return Object.fromEntries(
    names.map(name => {
      if (!(name in values)) {
        throw new Error(
          `${name} is listed in ${list} but has no value in scope.js`
        );
      }
      return [name, values[name]];
    })
  );
}

/** The scope's names from each peer, by peer, with their values. */
const peerScope = Object.fromEntries(
  Object.entries(peerScopeNames()).map(([peer, names]) => [
    peer,
    pick(PEER_VALUES[peer] ?? {}, names, `sandbox/packages.mjs (${peer})`),
  ])
);

/**
 * Where each name the scope holds beside the library's comes from, by the
 * module a sandbox imports it from: each package's exports, in
 * EXTRA_PACKAGES' order, then each peer's names.
 */
export const packageExports = {
  ...Object.fromEntries(
    EXTRA_PACKAGES.map(({ name }) => {
      if (!IMPORTED[name]) {
        throw new Error(
          `${name} is in sandbox/packages.mjs, and scope.js does not import it`
        );
      }
      return [name, Object.keys(IMPORTED[name])];
    })
  ),
  ...Object.fromEntries(
    Object.entries(peerScope).map(([peer, values]) => [
      peer,
      Object.keys(values),
    ])
  ),
};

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

const reactScope = pick({ useState, useEffect }, REACT_SCOPE_NAMES);
const docsOnlyScope = pick({ ProfileCard }, DOCS_ONLY_NAMES);

export const reactScopeNames = REACT_SCOPE_NAMES;
export const docsOnlyNames = DOCS_ONLY_NAMES;

export const scope = {
  ...BestaxBulma,
  ...Object.assign({}, ...EXTRA_PACKAGES.map(({ name }) => IMPORTED[name])),
  ...Object.assign({}, ...Object.values(peerScope)),
  Theme: SmartTheme, // Override with our smart Theme selector
  ...docsOnlyScope,
  React,
  ...reactScope,
};
