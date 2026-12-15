/**
 * lib/json-schema-check.mjs: the part of JSON Schema the repo's data
 * schemas use, each keyword held to what it means, and the refusal of a
 * schema that uses any other.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import {
  ANNOTATIONS,
  FORMATS,
  KEYWORDS,
  checkValue,
  schemaProblems,
} from './lib/json-schema-check.mjs';

/** Assert exactly one problem, matching `pattern`. */
function assertOne(problems, pattern) {
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0], pattern);
}

describe('checkValue', () => {
  it('takes true and refuses false', () => {
    assert.deepEqual(checkValue(1, true), []);
    assertOne(checkValue(1, false), /^the file is not allowed$/);
  });

  it('checks each type, an integer counting as a number', () => {
    const cases = [
      ['array', [], 1],
      ['boolean', false, 0],
      ['integer', 2, 2.5],
      ['null', null, 0],
      ['number', 2, '2'],
      ['object', {}, []],
      ['string', '', null],
    ];
    for (const [type, good, bad] of cases) {
      assert.deepEqual(checkValue(good, { type }), [], type);
      assertOne(
        checkValue(bad, { type }),
        new RegExp(`must be an? ${type}\\.`)
      );
    }
    assert.deepEqual(checkValue(2, { type: 'number' }), []);
    assertOne(
      checkValue(true, { type: ['string', 'null'] }),
      /must be a string or a null/
    );
  });

  it('stops at a wrong type, so nothing else is read from the value', () => {
    assertOne(
      checkValue(7, { type: 'string', minLength: 3, pattern: '^a' }),
      /must be a string/
    );
  });

  it('compares const and enum as JSON', () => {
    assert.deepEqual(checkValue({ a: [1] }, { const: { a: [1] } }), []);
    assertOne(checkValue({ a: [2] }, { const: { a: [1] } }), /must be/);
    assertOne(checkValue([1], { const: [1, 2] }), /must be \[1,2\]/);
    assertOne(checkValue({}, { const: [] }), /must be \[\]/);
    assertOne(checkValue({ a: 1 }, { const: { b: 1 } }), /must be/);
    assert.deepEqual(checkValue('b', { enum: ['a', 'b'] }), []);
    assertOne(checkValue('c', { enum: ['a', 'b'] }), /is "c", not one of a, b/);
  });

  it('measures and matches strings', () => {
    const schema = { minLength: 2, maxLength: 4, pattern: '^[a-z]+$' };
    assert.deepEqual(checkValue('abc', schema), []);
    assertOne(checkValue('', { minLength: 1 }), /is empty/);
    assertOne(checkValue('a', schema), /shorter than 2 characters/);
    assertOne(checkValue('abcde', schema), /longer than 4 characters/);
    assertOne(checkValue('AB', schema), /is "AB", which does not match/);
  });

  it('counts characters, not UTF-16 units', () => {
    // Four characters, eight UTF-16 units.
    assert.deepEqual(checkValue('🎉🎉🎉🎉', { maxLength: 4 }), []);
    assertOne(checkValue('🎉', { minLength: 2 }), /shorter than 2/);
  });

  it('checks the formats it knows', () => {
    assert.deepEqual(Object.keys(FORMATS).sort(), ['date', 'uri']);
    assert.deepEqual(checkValue('2026-02-28', { format: 'date' }), []);
    for (const bad of ['2026-02-30', '2026-2-1', 'soon']) {
      assertOne(checkValue(bad, { format: 'date' }), /is not a date/);
    }
    assert.deepEqual(checkValue('https://a.b/c', { format: 'uri' }), []);
    for (const bad of ['a.b/c', 'mailto:x', '']) {
      assertOne(checkValue(bad, { format: 'uri' }), /is not a uri/);
    }
  });

  it('checks arrays: length, repeats, and each item', () => {
    const schema = {
      minItems: 2,
      uniqueItems: true,
      prefixItems: [{ const: 'first' }],
      items: { type: 'string' },
    };
    assert.deepEqual(checkValue(['first', 'x'], schema), []);
    assertOne(checkValue(['first'], schema), /needs at least 2 items/);
    assertOne(checkValue([], { minItems: 1 }), /needs at least 1 item\./);
    assertOne(checkValue(['first', 'x', 'x'], schema), /lists "x" twice/);
    assertOne(checkValue(['x', 'y'], schema), /^`\[0\]` must be "first"/);
    assertOne(checkValue(['first', 3], schema), /^`\[1\]` must be a string/);
    assert.deepEqual(checkValue([1, 'a'], { prefixItems: [{}] }), []);
  });

  it('checks objects: required, known and extra fields', () => {
    const schema = {
      required: ['a', 'b'],
      properties: {
        a: { type: 'string' },
        b: { description: 'What b is for.' },
      },
      additionalProperties: false,
    };
    assert.deepEqual(checkValue({ a: 'x', b: 1 }, schema), []);
    const problems = checkValue({ a: 1, c: 2 }, schema);
    assert.deepEqual(problems, [
      'the file needs `b`. What b is for.',
      '`a` must be a string.',
      'the file has the unknown field `c`; the fields are a, b.',
    ]);
    const nested = { properties: { o: schema } };
    assert.match(
      checkValue({ o: { a: 'x', b: 1, c: 1 } }, nested)[0],
      /^`o` has the unknown field `c`/
    );
    assert.match(
      checkValue({ o: { a: 'x' } }, nested)[0],
      /^`o` needs `b`\. What b is for\./
    );
    assert.deepEqual(checkValue({ z: 1 }, { properties: {} }), []);
  });

  it('checks a map: its keys and its values', () => {
    const schema = {
      propertyNames: { pattern: '^[A-Z]' },
      additionalProperties: { type: 'string', minLength: 1 },
    };
    assert.deepEqual(checkValue({ Card: 'why' }, schema), []);
    assertOne(
      checkValue({ card: 'why' }, schema),
      /^the file's key is "card", which does not match/
    );
    assertOne(
      checkValue({ m: { card: 'why' } }, { properties: { m: schema } }),
      /^`m`'s key is "card"/
    );
    assertOne(checkValue({ Card: '' }, schema), /^`Card` is empty/);
  });

  it('names a location the way a reader writes it', () => {
    const schema = {
      properties: {
        list: { items: { properties: { 'odd key': { type: 'string' } } } },
      },
    };
    assertOne(
      checkValue({ list: [{ 'odd key': 1 }] }, schema),
      /^`list\[0\]\["odd key"\]` must be a string/
    );
  });

  it('adds the description of the schema a value broke', () => {
    assertOne(
      checkValue('x', { pattern: '^\\d+$', description: 'A count.' }),
      /does not match \^\\d\+\$\. A count\.$/
    );
  });

  it('follows a local $ref, beside the keywords next to it', () => {
    const root = {
      $defs: { slug: { type: 'string', pattern: '^[a-z-]+$' } },
      properties: { a: { $ref: '#/$defs/slug', maxLength: 3 } },
    };
    assert.deepEqual(checkValue({ a: 'ab' }, root), []);
    assertOne(checkValue({ a: 'AB' }, root), /does not match/);
    assertOne(checkValue({ a: 'abcd' }, root), /longer than 3/);
    const escaped = { $defs: { 'a/b': { const: 1 } }, $ref: '#/$defs/a~1b' };
    assertOne(checkValue(2, escaped), /must be 1/);
  });

  it('follows a $ref to a boolean schema or into an array', () => {
    const root = {
      $defs: { never: false, always: true },
      prefixItems: [{ const: 'first' }],
      properties: {
        a: { $ref: '#/$defs/never' },
        b: { $ref: '#/$defs/always' },
        c: { $ref: '#/prefixItems/0' },
      },
    };
    assert.deepEqual(schemaProblems(root), []);
    assertOne(checkValue({ a: 1 }, root), /^`a` is not allowed$/);
    assert.deepEqual(checkValue({ b: 1, c: 'first' }, root), []);
    assertOne(checkValue({ c: 'second' }, root), /^`c` must be "first"/);
  });

  it('reports a schema that leads back to itself, rather than looping', () => {
    const direct = {
      $defs: { id: { $ref: '#/$defs/id' } },
      $ref: '#/$defs/id',
    };
    assertOne(checkValue('x', direct), /leads back to itself/);
    const pair = {
      $defs: { a: { $ref: '#/$defs/b' }, b: { $ref: '#/$defs/a' } },
      properties: { v: { $ref: '#/$defs/a' } },
    };
    assertOne(
      checkValue({ v: 1 }, pair),
      /^`v` meets a schema that leads back/
    );
    // A loop inside `if` is reported too, not read as an `if` that failed.
    const viaIf = {
      $defs: { a: { if: { $ref: '#/$defs/a' }, then: { const: 1 } } },
      $ref: '#/$defs/a',
    };
    assertOne(checkValue(2, viaIf), /leads back to itself/);
    const ifOnly = {
      $defs: { a: { if: { $ref: '#/$defs/a' } } },
      $ref: '#/$defs/a',
    };
    assertOne(checkValue(2, ifOnly), /leads back to itself/);
    // An `if` that fails with a message that happens to read like a loop's
    // is still just an `if` that failed.
    assert.deepEqual(
      checkValue('x', { if: { const: 'leads back to itself' }, then: false }),
      []
    );
    // Recursion that moves to a child value is no loop.
    const tree = {
      $defs: {
        node: {
          type: 'object',
          properties: { kids: { items: { $ref: '#/$defs/node' } } },
        },
      },
      $ref: '#/$defs/node',
    };
    assert.deepEqual(checkValue({ kids: [{ kids: [{}] }] }, tree), []);
    assertOne(
      checkValue({ kids: [{ kids: [1] }] }, tree),
      /kids\[0\]\.kids\[0\]` must be an object/
    );
  });

  it('applies then when the value passes if', () => {
    const schema = {
      if: { required: ['type'], properties: { type: { const: 'port' } } },
      then: { required: ['source'] },
    };
    assert.deepEqual(checkValue({ type: 'original' }, schema), []);
    assert.deepEqual(checkValue({}, schema), []);
    assertOne(checkValue({ type: 'port' }, schema), /needs `source`/);
  });
});

describe('schemaProblems', () => {
  it('takes every keyword and annotation it lists', () => {
    const schema = {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $id: 'x',
      $comment: 'c',
      title: 't',
      description: 'd',
      default: {},
      examples: [],
      deprecated: false,
      markdownDescription: 'm',
      type: ['object', 'null'],
      required: [],
      additionalProperties: false,
      properties: {
        s: {
          $ref: '#/$defs/s',
          enum: ['a'],
          const: 'a',
          minLength: 1,
          maxLength: 2,
          format: 'date',
        },
        a: {
          items: true,
          prefixItems: [{ type: 'string' }],
          minItems: 1,
          uniqueItems: true,
        },
        m: { propertyNames: { pattern: '^a' }, additionalProperties: {} },
      },
      if: {},
      then: {},
      $defs: { s: { pattern: '^a$' } },
    };
    assert.deepEqual(schemaProblems(schema), []);
    for (const keyword of [...KEYWORDS, ...ANNOTATIONS]) {
      assert.ok(JSON.stringify(schema).includes(`"${keyword}"`), keyword);
    }
  });

  it('refuses a keyword it does not read, wherever it sits', () => {
    const problems = schemaProblems({
      properties: { a: { items: { oneOf: [] } } },
      $defs: { b: { minimum: 1 } },
    });
    assert.equal(problems.length, 2, problems.join('\n'));
    assert.match(problems[0], /^#\/properties\/a\/items uses `oneOf`/);
    assert.match(problems[1], /^#\/\$defs\/b uses `minimum`/);
  });

  it('refuses a keyword whose value it cannot use', () => {
    const problems = schemaProblems({
      required: true,
      properties: [],
      prefixItems: {},
      enum: 'a',
      minLength: -1,
      maxLength: 1.5,
      minItems: '2',
      uniqueItems: 'yes',
      type: [],
      pattern: 7,
      format: 1,
      $ref: 2,
      items: 'string',
      $defs: [],
    });
    assert.deepEqual(problems, [
      '#/required must be an array of field names',
      '#/properties must be an object of schemas',
      '#/prefixItems must be an array of schemas',
      '#/enum must be a non-empty array',
      '#/minLength must be a whole number, 0 or more',
      '#/maxLength must be a whole number, 0 or more',
      '#/minItems must be a whole number, 0 or more',
      '#/uniqueItems must be a boolean',
      '#/type must be a type name or an array of them',
      '#/pattern must be a string',
      '#/format must be a string',
      '#/$ref must be a string',
      '#/items must be a schema or a boolean',
      '#/$defs must be an object of schemas',
    ]);
  });

  it('refuses a $ref, type, format or pattern it cannot use', () => {
    const problems = schemaProblems({
      properties: {
        a: { $ref: '#/$defs/none' },
        b: { $ref: 'other.json#/x' },
        c: { type: ['string', 'text'] },
        d: { format: 'email' },
        e: { pattern: '(' },
        f: 'string',
      },
    });
    assert.equal(problems.length, 6, problems.join('\n'));
    assert.match(problems[0], /a\/\$ref points at nothing/);
    assert.match(problems[1], /b\/\$ref points at nothing/);
    assert.match(problems[2], /c\/type has "text"/);
    assert.match(problems[3], /d\/format is "email"; the formats it checks/);
    assert.match(problems[4], /e\/pattern is not a pattern/);
    assert.match(problems[5], /f is not a schema/);
  });

  it('reads the schemas in prefixItems, if, then and the rest', () => {
    for (const key of [
      'items',
      'if',
      'then',
      'propertyNames',
      'additionalProperties',
    ]) {
      assertOne(schemaProblems({ [key]: { not: {} } }), /uses `not`/);
    }
    assertOne(schemaProblems({ prefixItems: [{ not: {} }] }), /0 uses `not`/);
    assert.deepEqual(schemaProblems(true), []);
  });
});
