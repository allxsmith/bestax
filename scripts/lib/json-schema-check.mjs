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

/** The schema a local `$ref` (`#/$defs/name`) points at. */
function resolve(root, ref) {
  if (typeof ref !== 'string' || !ref.startsWith('#/')) return undefined;
  let node = root;
  for (const part of ref.slice(2).split('/')) {
    node = isObject(node)
      ? node[part.replace(/~1/g, '/').replace(/~0/g, '~')]
      : undefined;
  }
  return isObject(node) ? node : undefined;
}

/**
 * Problems with the schema itself: a keyword checkValue does not read, a
 * `$ref` that points nowhere, a `type`, `format` or `pattern` it cannot use.
 * A schema with any of these is not one to check files against.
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
      if (key === '$ref' && !resolve(schema, value)) {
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
    if (isObject(node.$defs)) {
      for (const [name, child] of Object.entries(node.$defs)) {
        walk(child, `${where}/$defs/${name}`);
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
  if (schema === true) return [];
  if (schema === false) return [`${at(path)} is not allowed`];
  if (schema.$ref !== undefined) {
    const target = resolve(root, schema.$ref);
    const rest = Object.fromEntries(
      Object.entries(schema).filter(([key]) => key !== '$ref')
    );
    return [
      ...checkValue(value, target, root, path),
      ...checkValue(value, rest, root, path),
    ];
  }
  const problems = [];
  const fail = what => {
    const why = schema.description ? ` ${schema.description}` : '';
    problems.push(`${at(path)} ${what}.${why}`);
  };

  if (schema.type !== undefined) {
    const types = [schema.type].flat();
    if (!types.some(type => hasType(value, type))) {
      fail(`must be ${types.map(type => `a ${type}`).join(' or ')}`);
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
        problems.push(...checkValue(item, itemSchema, root, [...path, i]));
      }
    });
  }

  if (isObject(value)) {
    for (const name of schema.required ?? []) {
      if (!Object.hasOwn(value, name)) {
        const child = schema.properties?.[name];
        const why = child?.description ? ` ${child.description}` : '';
        problems.push(
          `${path.length ? at(path) : 'the file'} needs \`${name}\`.${why}`
        );
      }
    }
    const properties = schema.properties ?? {};
    for (const [name, child] of Object.entries(value)) {
      if (schema.propertyNames !== undefined) {
        // Checked as a value at the top, then named as the key it is.
        const key = `${path.length ? at(path) : 'the file'}'s key`;
        for (const problem of checkValue(name, schema.propertyNames, root)) {
          problems.push(problem.replace(/^the file/, key));
        }
      }
      if (Object.hasOwn(properties, name)) {
        problems.push(
          ...checkValue(child, properties[name], root, [...path, name])
        );
      } else if (schema.additionalProperties === false) {
        const known = Object.keys(properties);
        problems.push(
          `${path.length ? at(path) : 'the file'} has the unknown field ` +
            `\`${name}\`; the fields are ${known.join(', ')}.`
        );
      } else if (isObject(schema.additionalProperties)) {
        problems.push(
          ...checkValue(child, schema.additionalProperties, root, [
            ...path,
            name,
          ])
        );
      }
    }
  }

  if (
    schema.if !== undefined &&
    schema.then !== undefined &&
    checkValue(value, schema.if, root, path).length === 0
  ) {
    problems.push(...checkValue(value, schema.then, root, path));
  }
  return problems;
}
