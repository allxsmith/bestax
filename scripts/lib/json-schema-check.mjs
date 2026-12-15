/**
 * Checks a JSON value against a JSON Schema, for the schemas the repo writes
 * for its own data files, such as templates/template.schema.json.
 *
 * A schema there does two jobs: an editor reads it to complete and check a
 * file as it is typed, and this module holds every file to the same schema in
 * the tests and the generators. So the rules live in the schema alone, and a
 * new field is a change to it, not to code here.
 *
 * It reads the part of JSON Schema those schemas use, listed in KEYWORDS, and
 * refuses a schema that uses any other keyword (schemaProblems), so a keyword
 * an editor enforces is never one this module skips without saying. It
 * imports nothing, so a generator that runs on the runner's Node with no
 * install can use it.
 *
 * Each problem names where in the value it is, what is wrong, and the
 * `description` of the schema it broke, which says what the value is for and
 * so what to write instead.
 */

/** The keywords checkValue reads. */
export const KEYWORDS = [
  '$ref',
  'additionalProperties',
  'const',
  'enum',
  'format',
  'if',
  'items',
  'maxLength',
  'minItems',
  'minLength',
  'pattern',
  'prefixItems',
  'properties',
  'propertyNames',
  'required',
  'then',
  'type',
  'uniqueItems',
];

/** Keywords that only describe, which an editor shows and nothing checks. */
export const ANNOTATIONS = [
  '$comment',
  '$defs',
  '$id',
  '$schema',
  'default',
  'deprecated',
  'description',
  'examples',
  'markdownDescription',
  'title',
];

/** The values `format` takes, each with its test. */
export const FORMATS = {
  /** A real calendar date written YYYY-MM-DD. */
  date: value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
    );
  },
  /** An absolute URL with a host. */
  uri: value => {
    try {
      return new URL(value).hostname !== '';
    } catch {
      return false;
    }
  },
};

const TYPES = [
  'array',
  'boolean',
  'integer',
  'null',
  'number',
  'object',
  'string',
];

const isObject = value =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The JSON Schema type of a parsed JSON value. */
function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'number';
  }
  return typeof value;
}

/** Whether a value has a JSON Schema type, where an integer is a number too. */
const hasType = (value, type) =>
  typeOf(value) === type || (type === 'number' && typeOf(value) === 'integer');

/** Two parsed JSON values equal as JSON. */
function same(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, i) => same(item, b[i]))
    );
  }
  if (isObject(a) || isObject(b)) {
    if (!isObject(a) || !isObject(b)) return false;
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every(key => Object.hasOwn(b, key) && same(a[key], b[key]))
    );
  }
  return a === b;
}

/** A location in the value, as a reader writes it: `origin.author.url`. */
function at(path) {
  if (path.length === 0) return 'the file';
  const text = path
    .map((part, i) =>
      typeof part === 'number'
        ? `[${part}]`
        : /^[A-Za-z_$][\w$]*$/.test(part)
          ? `${i ? '.' : ''}${part}`
          : `[${JSON.stringify(part)}]`
    )
    .join('');
  return `\`${text}\``;
}

const shown = value => JSON.stringify(value);

/**
 * The schema a local `$ref` (`#/$defs/name`, `#/prefixItems/0`) points at:
 * an object or a boolean schema, or undefined when it points at nothing.
 */
function resolve(root, ref) {
  if (typeof ref !== 'string' || !ref.startsWith('#/')) return undefined;
  let node = root;
  for (const raw of ref.slice(2).split('/')) {
    const part = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    if (Array.isArray(node) && /^(?:0|[1-9]\d*)$/.test(part)) {
      node = node[Number(part)];
    } else if (isObject(node) && Object.hasOwn(node, part)) {
      node = node[part];
    } else {
      return undefined;
    }
  }
  return isObject(node) || typeof node === 'boolean' ? node : undefined;
}

const isSchema = value => isObject(value) || typeof value === 'boolean';
const isCount = value => Number.isInteger(value) && value >= 0;

/**
 * What each keyword's value must be, so a schema checkValue would trip over
 * is refused before any file is checked against it.
 */
const OPERANDS = {
  $ref: [value => typeof value === 'string', 'a string'],
  additionalProperties: [isSchema, 'a schema or a boolean'],
  const: [() => true, ''],
  enum: [
    value => Array.isArray(value) && value.length > 0,
    'a non-empty array',
  ],
  format: [value => typeof value === 'string', 'a string'],
  if: [isSchema, 'a schema or a boolean'],
  items: [isSchema, 'a schema or a boolean'],
  maxLength: [isCount, 'a whole number, 0 or more'],
  minItems: [isCount, 'a whole number, 0 or more'],
  minLength: [isCount, 'a whole number, 0 or more'],
  pattern: [value => typeof value === 'string', 'a string'],
  prefixItems: [value => Array.isArray(value), 'an array of schemas'],
  properties: [isObject, 'an object of schemas'],
  propertyNames: [isSchema, 'a schema or a boolean'],
  required: [
    value =>
      Array.isArray(value) && value.every(name => typeof name === 'string'),
    'an array of field names',
  ],
  then: [isSchema, 'a schema or a boolean'],
  type: [
    value =>
      typeof value === 'string' ||
      (Array.isArray(value) &&
        value.length > 0 &&
        value.every(type => typeof type === 'string')),
    'a type name or an array of them',
  ],
  uniqueItems: [value => typeof value === 'boolean', 'a boolean'],
};

/**
 * Problems with the schema itself: a keyword checkValue does not read, one
 * whose value it cannot use, a `$ref` that points nowhere, and a `type`,
 * `format` or `pattern` it cannot check. A schema with any of these is not
 * one to check files against.
 */
export function schemaProblems(schema) {
  const problems = [];
  const walk = (node, where) => {
    if (typeof node === 'boolean') return;
    if (!isObject(node)) {
      problems.push(`${where} is not a schema`);
      return;
    }
    for (const [key, value] of Object.entries(node)) {
      if (ANNOTATIONS.includes(key)) continue;
      if (!KEYWORDS.includes(key)) {
        problems.push(
          `${where} uses \`${key}\`, which scripts/lib/json-schema-check.mjs ` +
            'does not check; use the keywords it reads (KEYWORDS), or teach ' +
            'it this one'
        );
        continue;
      }
      const here = `${where}/${key}`;
      const [valid, what] = OPERANDS[key];
      if (!valid(value)) {
        problems.push(`${here} must be ${what}`);
        continue;
      }
      if (key === '$ref' && resolve(schema, value) === undefined) {
        problems.push(`${here} points at nothing in the schema`);
      } else if (key === 'type') {
        for (const type of [value].flat()) {
          if (!TYPES.includes(type)) problems.push(`${here} has "${type}"`);
        }
      } else if (key === 'format' && !Object.hasOwn(FORMATS, value)) {
        problems.push(
          `${here} is "${value}"; the formats it checks are ` +
            Object.keys(FORMATS).join(', ')
        );
      } else if (key === 'pattern') {
        try {
          new RegExp(value, 'u');
        } catch (err) {
          problems.push(`${here} is not a pattern: ${err.message}`);
        }
      } else if (key === 'properties') {
        for (const [name, child] of Object.entries(value)) {
          walk(child, `${here}/${name}`);
        }
      } else if (key === 'prefixItems') {
        value.forEach((child, i) => walk(child, `${here}/${i}`));
      } else if (
        [
          'items',
          'if',
          'then',
          'propertyNames',
          'additionalProperties',
        ].includes(key)
      ) {
        walk(value, here);
      }
    }
    if (node.$defs !== undefined) {
      if (!isObject(node.$defs)) {
        problems.push(`${where}/$defs must be an object of schemas`);
      } else {
        for (const [name, child] of Object.entries(node.$defs)) {
          walk(child, `${where}/$defs/${name}`);
        }
      }
    }
  };
  walk(schema, '#');
  return problems;
}

/**
 * Every problem with `value` against `schema`, `root` being the schema a
 * `$ref` resolves in. Each is one sentence, starting with where it is.
 */
export function checkValue(value, schema, root = schema, path = []) {
  return check(value, schema, root, path, new Set()).map(found => found.text);
}

/**
 * checkValue's work: each problem as `{ text, loop }`, where `loop` marks the
 * one a `$ref`, `if` or `then` raises when it leads back to a schema already
 * applied to the same value (`active`), so a loop inside `if` is told apart
 * from an `if` that simply failed to match.
 */
function check(value, schema, root, path, active) {
  const found = text => ({ text, loop: false });
  if (schema === true) return [];
  if (schema === false) return [found(`${at(path)} is not allowed`)];
  if (active.has(schema)) {
    return [
      {
        text:
          `${at(path)} meets a schema that leads back to itself through ` +
          '$ref, if or then without reaching a value, so it cannot be ' +
          'checked; fix the schema',
        loop: true,
      },
    ];
  }
  const here = new Set(active).add(schema);
  if (schema.$ref !== undefined) {
    const target = resolve(root, schema.$ref);
    const rest = Object.fromEntries(
      Object.entries(schema).filter(([key]) => key !== '$ref')
    );
    return [
      ...check(value, target, root, path, here),
      ...check(value, rest, root, path, here),
    ];
  }
  const problems = [];
  const fail = what => {
    const why = schema.description ? ` ${schema.description}` : '';
    problems.push(found(`${at(path)} ${what}.${why}`));
  };

  if (schema.type !== undefined) {
    const types = [schema.type].flat();
    if (!types.some(type => hasType(value, type))) {
      const article = type => (/^[aeiou]/.test(type) ? 'an' : 'a');
      fail(
        `must be ${types.map(type => `${article(type)} ${type}`).join(' or ')}`
      );
      return problems;
    }
  }
  if (Object.hasOwn(schema, 'const') && !same(value, schema.const)) {
    fail(`must be ${shown(schema.const)}`);
  }
  if (schema.enum && !schema.enum.some(item => same(value, item))) {
    fail(
      `is ${shown(value)}, not one of ${schema.enum.map(String).join(', ')}`
    );
  }

  if (typeof value === 'string') {
    // In characters, as JSON Schema and the editors count them, not in the
    // UTF-16 units a string's length counts.
    const length = [...value].length;
    if (schema.minLength !== undefined && length < schema.minLength) {
      fail(
        length === 0
          ? 'is empty'
          : `is shorter than ${schema.minLength} characters`
      );
    }
    if (schema.maxLength !== undefined && length > schema.maxLength) {
      fail(`is longer than ${schema.maxLength} characters`);
    }
    if (
      schema.pattern !== undefined &&
      !new RegExp(schema.pattern, 'u').test(value)
    ) {
      fail(`is ${shown(value)}, which does not match ${schema.pattern}`);
    }
    if (schema.format !== undefined && !FORMATS[schema.format](value)) {
      fail(`is ${shown(value)}, which is not a ${schema.format}`);
    }
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      fail(
        `needs at least ${schema.minItems} ${schema.minItems === 1 ? 'item' : 'items'}`
      );
    }
    if (schema.uniqueItems) {
      value.forEach((item, i) => {
        if (value.findIndex(other => same(other, item)) < i) {
          fail(`lists ${shown(item)} twice`);
        }
      });
    }
    const prefix = schema.prefixItems ?? [];
    value.forEach((item, i) => {
      const itemSchema = i < prefix.length ? prefix[i] : schema.items;
      if (itemSchema !== undefined) {
        problems.push(
          ...check(item, itemSchema, root, [...path, i], new Set())
        );
      }
    });
  }

  if (isObject(value)) {
    for (const name of schema.required ?? []) {
      if (!Object.hasOwn(value, name)) {
        const child = schema.properties?.[name];
        const why = child?.description ? ` ${child.description}` : '';
        problems.push(
          found(
            `${path.length ? at(path) : 'the file'} needs \`${name}\`.${why}`
          )
        );
      }
    }
    const properties = schema.properties ?? {};
    for (const [name, child] of Object.entries(value)) {
      if (schema.propertyNames !== undefined) {
        // Checked as a value at the top, then named as the key it is.
        const key = `${path.length ? at(path) : 'the file'}'s key`;
        for (const problem of check(
          name,
          schema.propertyNames,
          root,
          [],
          new Set()
        )) {
          problems.push({
            ...problem,
            text: problem.text.replace(/^the file/, key),
          });
        }
      }
      if (Object.hasOwn(properties, name)) {
        problems.push(
          ...check(child, properties[name], root, [...path, name], new Set())
        );
      } else if (schema.additionalProperties === false) {
        const known = Object.keys(properties);
        problems.push(
          found(
            `${path.length ? at(path) : 'the file'} has the unknown field ` +
              `\`${name}\`; the fields are ${known.join(', ')}.`
          )
        );
      } else if (isObject(schema.additionalProperties)) {
        problems.push(
          ...check(
            child,
            schema.additionalProperties,
            root,
            [...path, name],
            new Set()
          )
        );
      }
    }
  }

  if (schema.if !== undefined) {
    // A loop inside `if` is a fault in the schema, not an `if` that failed
    // to match, so it is reported rather than taken as a reason to skip.
    const tried = check(value, schema.if, root, path, here);
    const loops = tried.filter(problem => problem.loop);
    if (loops.length) problems.push(...loops);
    else if (tried.length === 0 && schema.then !== undefined) {
      problems.push(...check(value, schema.then, root, path, here));
    }
  }
  return problems;
}
