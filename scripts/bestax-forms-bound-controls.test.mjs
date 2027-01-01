/**
 * Hold every bestax-bulma form control to a `bind` prop, and bestax-forms to
 * a test file for each (#2911).
 *
 * A form control is a module of `bulma-ui/src/form/`, the list the control
 * contract test in that folder reads. Each one is exported through `bindable`,
 * which is what gives it `bind`, declares `bind` on its props, and has a test
 * in `bestax-forms/src/forms/__tests__/` that binds it to a React Hook Form
 * field, or has a line below saying why it takes none. So a control added to
 * bestax-bulma fails here until it binds, or until someone says why it
 * doesn't.
 *
 * This reads the sources of two packages rather than a build, so it lives
 * with the root suite and needs nothing built.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const CONTROLS = join(REPO, 'bulma-ui', 'src', 'form');
const TESTS = join(REPO, 'bestax-forms', 'src', 'forms', '__tests__');

/** Modules of the folder that take no `bind`, each with its reason. */
const NEVER_BOUND = {
  Radio: 'one radio holds no field: a group is bound through Radios',
  RadioCard: 'one option of a group, as Radio is: bind the Radios around it',
  Calendar: 'it takes no `name`; bind one with FormField',
  Field: 'layout around a control, not a control',
  Control: 'layout around a control, not a control',
  Fieldset: 'layout around a group of controls, not a control',
  InputBase: 'a bare control, bound with FormField',
  TextAreaBase: 'a bare control, bound with FormField',
  PasswordInputBase: 'a bare control, bound with FormField',
  SelectBase: 'a bare control, bound with FormField',
  ColorInputBase: 'a bare control, bound with FormField',
  DateInputBase: 'a bare control, bound with FormField',
  DateRangeInputBase: 'a bare control, bound with FormField',
  MultiDateInputBase: 'a bare control, bound with FormField',
  DateTimeInputBase: 'a bare control, bound with FormField',
  DateTimeRangeInputBase: 'a bare control, bound with FormField',
  TimeInputBase: 'a bare control, bound with FormField',
  TimeRangeInputBase: 'a bare control, bound with FormField',
  FormContext: 'shared by the controls, not a control',
  bindable: 'what gives the controls their `bind`, not a control',
  groupFieldset: 'shared by the controls, not a control',
  useFieldMessage: 'shared by the controls, not a control',
};

/** The modules of bestax-bulma's form folder, as the contract test lists them. */
const modules = readdirSync(CONTROLS)
  .filter(file => file.endsWith('.tsx') && !file.includes('.stories.'))
  .map(file => file.replace(/\.tsx$/, ''))
  .sort();

const controls = modules.filter(name => !(name in NEVER_BOUND));
const source = name => readFileSync(join(CONTROLS, `${name}.tsx`), 'utf8');

/** Whether the module's component is exported through `bindable`. */
const isBindable = name =>
  new RegExp(
    `^export const ${name} = (?:withSubComponents\\(\\s*)?bindable\\(`,
    'm'
  ).test(source(name));

describe('every bestax-bulma form control binds to a field', () => {
  it('reads a folder of form controls', () => {
    assert.ok(
      controls.includes('Input') && controls.includes('Select'),
      CONTROLS
    );
  });

  it('exports each control through bindable, or has a line saying why not', () => {
    const missing = controls.filter(name => !isBindable(name));
    assert.deepEqual(
      missing,
      [],
      `No \`bind\` on: ${missing.join(', ')}. Export the control as ` +
        '`export const <Name> = bindable(<Name>Control, …)` ' +
        '(bulma-ui/src/form/bindable.tsx). A module that takes no field goes ' +
        'in NEVER_BOUND in scripts/bestax-forms-bound-controls.test.mjs, ' +
        'with the reason.'
    );
  });

  it('documents bind on the props of each control', () => {
    const missing = controls.filter(
      name => !/^ {2}bind\??: FieldBinding</m.test(source(name))
    );
    assert.deepEqual(missing, [], `No typed \`bind\` on: ${missing}`);
  });

  it('tests each control against React Hook Form', () => {
    const missing = controls.filter(
      name => !existsSync(join(TESTS, `${name}.test.tsx`))
    );
    assert.deepEqual(
      missing,
      [],
      `No bestax-forms/src/forms/__tests__/<Name>.test.tsx for: ${missing}`
    );
  });

  it('lists nothing that binds, and nothing that is gone', () => {
    const listed = Object.keys(NEVER_BOUND);
    assert.deepEqual(
      listed.filter(name => modules.includes(name) && isBindable(name)),
      []
    );
    assert.deepEqual(
      listed.filter(name => !modules.includes(name)),
      []
    );
  });

  it('gives a reason for each control it never binds', () => {
    for (const [name, reason] of Object.entries(NEVER_BOUND)) {
      assert.ok(reason.trim().length > 10, `${name} needs a reason`);
    }
  });
});
