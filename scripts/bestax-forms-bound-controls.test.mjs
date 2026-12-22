/**
 * Hold bestax-forms to a bound component for every bestax-bulma form control
 * (#2911).
 *
 * A form control is a module of `bulma-ui/src/form/`, the list the control
 * contract test in that folder reads. Each one needs a `Form<Name>` in
 * `bestax-forms/src/forms/` that the package's barrel exports, or a line in
 * one of the two lists below. So a control added to bestax-bulma fails here
 * until it's bound, or until someone says why it isn't.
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
const FORMS = join(REPO, 'bestax-forms', 'src');

/**
 * Controls whose bound component hasn't been written yet. The PR that binds
 * one removes its line, and the suite fails on a line left behind.
 */
const NOT_BOUND_YET = [
  // Text
  'TextArea',
  'PasswordInput',
  'Autocomplete',
  // Choice
  'Checkbox',
  'Checkboxes',
  'CheckboxCard',
  'Radios',
  'RadioCard',
  'Switch',
  'Select',
  'Combobox',
  'TreeSelect',
  'Cascader',
  // Numbers
  'Numberinput',
  'Slider',
  'Rate',
  // Dates and times
  'DateInput',
  'DateRangeInput',
  'TimeInput',
  'DateTimeInput',
  // The rest
  'ColorInput',
  'ColorPicker',
  'Taginput',
  'File',
  'Dropzone',
];

/** Modules of the folder that get no bound component, each with its reason. */
const NEVER_BOUND = {
  Radio: 'one radio holds no field: a group is bound through Radios',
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
  DateTimeInputBase: 'a bare control, bound with FormField',
  TimeInputBase: 'a bare control, bound with FormField',
  FormContext: 'shared by the controls, not a control',
  groupFieldset: 'shared by the controls, not a control',
  useFieldMessage: 'shared by the controls, not a control',
};

/** The modules of bestax-bulma's form folder, as the contract test lists them. */
const modules = readdirSync(CONTROLS)
  .filter(file => file.endsWith('.tsx') && !file.includes('.stories.'))
  .map(file => file.replace(/\.tsx$/, ''))
  .sort();

const barrel = readFileSync(join(FORMS, 'index.ts'), 'utf8');

/** Whether bestax-forms has `Form<name>` as a module that its barrel exports. */
function isBound(name) {
  const bound = `Form${name}`;
  const file = join(FORMS, 'forms', `${bound}.tsx`);
  return (
    existsSync(file) &&
    barrel.includes(`export * from './forms/${bound}';`) &&
    new RegExp(`^export const ${bound} = `, 'm').test(
      readFileSync(file, 'utf8')
    )
  );
}

describe('bestax-forms binds every bestax-bulma form control', () => {
  it('reads a folder of form controls', () => {
    assert.ok(
      modules.includes('Input') && modules.includes('Select'),
      CONTROLS
    );
  });

  it('has a Form<Name> for each control, or a line saying why not', () => {
    const missing = modules.filter(
      name =>
        !(name in NEVER_BOUND) &&
        !NOT_BOUND_YET.includes(name) &&
        !isBound(name)
    );
    assert.deepEqual(
      missing,
      [],
      `No bound component for: ${missing.join(', ')}. Each form control in ` +
        'bulma-ui/src/form/ needs a `Form<Name>` in bestax-forms/src/forms/, ' +
        "exported from bestax-forms/src/index.ts with `export * from './forms/Form<Name>';`. " +
        'A module that takes no bound form goes in NEVER_BOUND in ' +
        'scripts/bestax-forms-bound-controls.test.mjs, with the reason.'
    );
  });

  it('lists nothing that is bound, and nothing that is gone', () => {
    const listed = [...NOT_BOUND_YET, ...Object.keys(NEVER_BOUND)];
    // NEVER_BOUND isn't asked: `FormField` is the package's own component,
    // not a bound `Field`.
    assert.deepEqual(
      NOT_BOUND_YET.filter(name => isBound(name)),
      [],
      'A control in NOT_BOUND_YET has a bound component now. Remove its line.'
    );
    assert.deepEqual(
      listed.filter(name => !modules.includes(name)),
      [],
      'A line in NOT_BOUND_YET or NEVER_BOUND names no module of ' +
        'bulma-ui/src/form/.'
    );
    assert.deepEqual(
      NOT_BOUND_YET.filter(name => name in NEVER_BOUND),
      [],
      'A control is in both lists.'
    );
  });

  it('gives a reason for each control it never binds', () => {
    for (const [name, reason] of Object.entries(NEVER_BOUND)) {
      assert.ok(reason.trim().length > 10, `${name} needs a reason`);
    }
  });
});
