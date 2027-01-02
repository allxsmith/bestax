import { Kbd, Paragraph, Box, DescriptionList } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import { alone } from './_inline';
const PX: Record<string, string> = {
  '14px': 'default',
  '12px': '7',
  '16px': '6',
  '20px': '5',
  '24px': '4',
};
/** The key takes its border and fill from the text color, so only one in the body text color looks like the component. */
const plain = (el: Element) => {
  const t = document.createElement('span');
  t.style.color = 'var(--bulma-text)';
  el.parentElement!.append(t);
  const same = getComputedStyle(t).color === getComputedStyle(el).color;
  t.remove();
  return same;
};
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    !p.bgColor &&
    s.fontSize in PX &&
    s.fontWeight === '400' &&
    el.getClientRects().length === 1 &&
    plain(el)
  );
};
const key = (el: Element) => el.querySelector('[aria-hidden]') ?? el;
const Keys = ({ keys }: { keys: string[] }) => (
  <kbd
    className="kbd-group"
    style={{ display: 'inline-flex', verticalAlign: 'top' }}
  >
    <span
      data-kit-slot=""
      data-kit-name="children"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
    >
      {keys.map((k, i) => [
        i ? (
          <span key={k + i} data-kit-name="separator">
            +
          </span>
        ) : null,
        <Kbd key={k}>{k}</Kbd>,
      ])}
    </span>
  </kbd>
);
export default kit({
  name: 'Kbd',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Kbd',
      of: Kbd,
      when: asDrawn,
      description: 'One key on the keyboard.',
      gap: 32,
      axes: { textSize: ['default', '7', '6', '5', '4'] },
      render: v => <Kbd textSize={val(v.textSize)}>Esc</Kbd>,
      text: { children: key },
      toVariant: (p, el) => ({ textSize: PX[getComputedStyle(el).fontSize] }),
    },
    {
      name: 'Elements/Kbd/Group',
      code: (_v, p) => <Kbd.Group>{p.parts('children')}</Kbd.Group>,
      of: Kbd.Group,
      when: (p, el) =>
        alone(el, true) &&
        plain(el) &&
        getComputedStyle(el).fontSize === '16px',
      description:
        'Keys pressed together. The slot holds the keys and the signs between them.',
      render: () => <Keys keys={['Ctrl', 'K']} />,
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
    },
  ],
  examples: [
    {
      title: 'In a hint',
      render: () => (
        <Paragraph>
          Press <Kbd>Esc</Kbd> to close.
        </Paragraph>
      ),
    },
    {
      title: 'A list of shortcuts',
      width: 480,
      render: () => (
        <Box>
          <DescriptionList orientation="horizontal">
            <DescriptionList.Item>
              <DescriptionList.Label style={{ width: 120 }}>
                Search
              </DescriptionList.Label>
              <DescriptionList.Value>
                <Kbd.Group>
                  <Kbd>Ctrl</Kbd>
                  <Kbd>K</Kbd>
                </Kbd.Group>
              </DescriptionList.Value>
            </DescriptionList.Item>
            <DescriptionList.Item>
              <DescriptionList.Label style={{ width: 120 }}>
                Command list
              </DescriptionList.Label>
              <DescriptionList.Value>
                <Kbd.Group>
                  <Kbd>Ctrl</Kbd>
                  <Kbd>Shift</Kbd>
                  <Kbd>P</Kbd>
                </Kbd.Group>
              </DescriptionList.Value>
            </DescriptionList.Item>
            <DescriptionList.Item>
              <DescriptionList.Label style={{ width: 120 }}>
                Go back
              </DescriptionList.Label>
              <DescriptionList.Value>
                <Kbd>Esc</Kbd>
              </DescriptionList.Value>
            </DescriptionList.Item>
          </DescriptionList>
        </Box>
      ),
    },
  ],
  docs: {
    summary: 'Shows a key to press, or several keys pressed together.',
    anatomy: [
      [
        'Kbd',
        'One key: its name, a thin border that is thicker at the bottom, and a faint fill.',
      ],
      ['Kbd/Group', 'A slot with keys and the sign between them.'],
    ],
    usage: [
      'With `textSize` at default the key is a little smaller than the text around it, 14 pixels next to 16.',
      'For more keys, copy a key and a sign inside the slot of Kbd/Group.',
      'In code the border and the fill follow the text color, so a key also works on a button or a tooltip. In the kit, recolor the three layers by hand there.',
      'Write key names as they are on the keyboard: Ctrl, Shift, Esc.',
    ],
    dos: ['Put the shortcut next to the action it starts.'],
    donts: [
      "Don't make a key look like a button people can click.",
      "Don't use a symbol such as the command sign without telling developers its name.",
    ],
    a11y: [
      'Screen readers read a key as plain text: "Ctrl plus K".',
      'A key never takes focus.',
      'A symbol needs its name in words. In code that is `label`.',
    ],
  },
});
