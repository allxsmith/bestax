/**
 * The library sources' universal helpers on a bestax part that takes no
 * helper props (#2399): one table per source, read by one hint and written by
 * one loop (`writeHelpersAsClasses`), so a literal means the same in each.
 * Run through all three, since each transform has to call it.
 */

import bloomerTransform from '../../bloomer/transform.js';
import rbcTransform from '../../react-bulma-components/transform.js';
import rbxTransform from '../../rbx/transform.js';
import { runTransform } from '../../../runner.js';
import { helperClassHint, type HelperClasses } from '../helper-classes.js';
import type { TodoEntry } from '../../../types.js';

type Transform = typeof rbcTransform;

interface Source {
  name: string;
  transform: Transform;
  /** A module whose helperless part carries `attrs`. */
  module: (attrs: string) => string;
  /** That part as bestax writes it, with `attrs`. */
  part: (attrs: string) => string;
  /** A flag, its class, a value helper given `right`, and its class. */
  flag: [string, string];
  value: [string, string];
  /** A value helper given a number literal, and its class. */
  number: [string, string];
}

const SOURCES: Source[] = [
  {
    name: 'bloomer',
    transform: bloomerTransform,
    module: attrs =>
      `import { Panel, PanelHeading } from 'bloomer';\nexport const A = (p: any) => <Panel><PanelHeading ${attrs}>x</PanelHeading></Panel>;\n`,
    part: attrs => `<Panel.Heading${attrs}>x</Panel.Heading>`,
    flag: ['isClearfix', 'is-clearfix'],
    value: ['isPulled', 'is-pulled-right'],
    number: ['hasTextColor={5}', 'has-text-5'],
  },
  {
    name: 'rbx',
    transform: rbxTransform,
    module: attrs =>
      `import { Panel } from 'rbx';\nexport const A = (p: any) => <Panel><Panel.Heading ${attrs}>x</Panel.Heading></Panel>;\n`,
    part: attrs => `<Panel.Heading${attrs}>x</Panel.Heading>`,
    flag: ['clearfix', 'is-clearfix'],
    value: ['pull', 'is-pulled-right'],
    number: ['textSize={4}', 'is-size-4'],
  },
  {
    name: 'react-bulma-components',
    transform: rbcTransform,
    module: attrs =>
      `import { Panel } from 'react-bulma-components';\nexport const A = (p: any) => <Panel><Panel.Header ${attrs}>x</Panel.Header></Panel>;\n`,
    part: attrs => `<Panel.Heading${attrs}>x</Panel.Heading>`,
    flag: ['clearfix', 'is-clearfix'],
    value: ['pull', 'is-pulled-right'],
    number: ['m={2}', 'm-2'],
  },
];

function migrate(source: Source, attrs: string) {
  const todos: TodoEntry[] = [];
  const { output } = runTransform(
    source.transform,
    'case.tsx',
    source.module(attrs),
    { add: entry => todos.push(entry) }
  );
  return { output: output ?? '', todos, rules: todos.map(t => t.rule) };
}

describe.each(SOURCES)(
  '$name helpers on a part that takes no helper props',
  source => {
    const [flag, flagClass] = source.flag;
    const [value, valueClass] = source.value;
    const [number, numberClass] = source.number;

    it('writes a flag, a value and a number as their classes', () => {
      const { output, rules } = migrate(
        source,
        `${flag} ${value}="right" ${number}`
      );
      expect(rules).toEqual([]);
      expect(output).toContain(
        source.part(` className="${flagClass} ${valueClass} ${numberClass}"`)
      );
    });

    it('writes no class for a falsy literal, which set none', () => {
      const zero = number.replace(/\{\d+\}/, '{0}');
      const { output, rules } = migrate(
        source,
        `${flag}={false} ${value}="" ${zero}`
      );
      expect(rules).toEqual([]);
      expect(output).toContain(source.part(''));
    });

    it('names the class in a TODO where none can be written', () => {
      for (const [attrs, kept, says] of [
        // A value helper given no value has no class.
        [value, '', 'carries no value here'],
        [`${value}={p.side}`, '', '`is-pulled-<side>`'],
        // A spread after the className could replace it.
        [`{...p} ${flag}`, ' {...p}', 'the `className` its spread may carry'],
        [`className={p.c} ${flag}`, ' className={p.c}', 'is dynamic here'],
      ]) {
        const { output, todos } = migrate(source, attrs);
        const name = attrs.includes(flag) ? flag : value;
        expect([attrs, todos.map(t => t.rule)]).toEqual([
          attrs,
          [`prop:${name}`],
        ]);
        expect(todos[0].message).toContain(says);
        expect(output).toContain(source.part(kept));
      }
    });
  }
);

describe('helperClassHint', () => {
  const classes: HelperClasses = {
    flag: 'is-flag',
    side: { prefix: 'is-pulled-', placeholder: '<side>' },
    align: {
      prefix: 'has-text-',
      placeholder: '<alignment>',
      values: { center: 'centered' },
    },
    hide: {
      prefix: 'is-hidden-',
      placeholder: '<viewport>',
      bare: 'is-hidden',
    },
    dom: null,
  };
  const hint = (name: string, value?: string | number | boolean) =>
    helperClassHint(classes, name, value);

  it("gives a flag's class for a truthy or unread value", () => {
    expect([hint('flag'), hint('flag', true), hint('flag', 1)]).toEqual([
      'is-flag',
      'is-flag',
      'is-flag',
    ]);
  });

  it('gives a value its class, spelled the way the table says', () => {
    expect(hint('side', 'left')).toBe('is-pulled-left');
    expect(hint('side', 3)).toBe('is-pulled-3');
    expect(hint('align', 'center')).toBe('has-text-centered');
    expect(hint('align', 'right')).toBe('has-text-right');
  });

  it('gives the placeholder for a value it cannot read or none, or the class set bare', () => {
    expect(hint('side')).toBe('is-pulled-<side>');
    expect(hint('side', true)).toBe('is-pulled-<side>');
    expect(hint('hide', true)).toBe('is-hidden');
    expect(hint('hide', 'mobile')).toBe('is-hidden-mobile');
  });

  it('gives nothing for a falsy literal, a prop with no class, or a stranger', () => {
    for (const value of [false, 0, '']) {
      expect([value, hint('flag', value), hint('side', value)]).toEqual([
        value,
        null,
        null,
      ]);
    }
    expect(hint('dom', true)).toBeNull();
    expect(hint('toString')).toBeNull();
    expect(hint('align', 'constructor')).toBe('has-text-constructor');
  });
});
