import { Content, Splitter, Title } from '@allxsmith/bestax-bulma';
import { kit, type KitSet, type V } from 'kit';
const H = 320,
  W = 720;
const Ph = ({ children }: { children: string }) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexGrow: 1,
      minHeight: 40,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    {children}
  </div>
);
const box = { display: 'flex', flexDirection: 'column' } as const;
/** The first pane keeps its size and the second fills, so a designer can drag the first one wider. */
const pin = (host: HTMLElement) => {
  const s = host.querySelector('.splitter') as HTMLElement;
  const [a, b] = [...s.children].filter(c =>
    c.classList.contains('splitter-pane')
  ) as HTMLElement[];
  const v = s.classList.contains('is-vertical'),
    r = a.getBoundingClientRect();
  a.style.flex = 'none';
  if (v) a.style.height = Math.round(r.height) + 'px';
  else a.style.width = Math.round(r.width) + 'px';
  b.style.flex = '1 1 0';
  host.querySelectorAll<HTMLElement>('.splitter-pane').forEach(p => {
    p.style.overflow = 'hidden';
  });
  // the handle and its buttons share a box, so they move together when the first pane is resized
  const h = s.querySelector('.splitter-handle') as HTMLElement,
    k = s.querySelector('.splitter-buttons') as HTMLElement | null;
  if (!k) return;
  const b2 = document.createElement('div');
  b2.className = s.className;
  b2.dataset.kitName = 'handle';
  b2.style.cssText =
    'position:relative;flex:none;margin:0;min-width:0;min-height:0;' +
    (v ? 'height:12px;width:auto' : 'width:12px;height:auto');
  h.before(b2);
  b2.append(h, k);
  k.style.cssText = v
    ? 'position:absolute;inset:auto;left:0;right:0;top:-6px;block-size:24px;inline-size:auto;margin:0'
    : 'position:absolute;inset:auto;top:0;bottom:0;left:-6px;inline-size:24px;block-size:auto;margin:0';
};
const set = (
  name: string,
  description: string,
  collapsed: boolean
): KitSet => ({
  name: 'Layout/Splitter/' + name,
  of: Splitter,
  description,
  axes: {
    orientation: ['horizontal', 'vertical'],
    stepButtons: ['false', 'true'],
    state: ['default', 'hovered', 'focused'],
  },
  cols: 'state',
  width: W,
  force: v =>
    v.state === 'default'
      ? undefined
      : {
          '.splitter-handle':
            v.state === 'hovered' ? ['hover'] : ['focus', 'focus-visible'],
        },
  act: pin,
  render: (v: V) => (
    <Splitter
      orientation={v.orientation as 'vertical'}
      height={H}
      stepButtons={v.stepButtons === 'true'}
    >
      <Splitter.Pane
        label="Files"
        defaultSize={v.orientation === 'vertical' ? 40 : 30}
        minSize={10}
        collapsible={collapsed || v.stepButtons === 'true'}
        defaultCollapsed={collapsed}
        style={box}
        data-kit-name="pane1"
      >
        {collapsed ? null : <Ph>Pane</Ph>}
      </Splitter.Pane>
      <Splitter.Pane label="Editor" style={box} data-kit-name="pane2">
        <Ph>Pane</Ph>
      </Splitter.Pane>
    </Splitter>
  ),
  slots: {
    ...(collapsed ? {} : { pane1: '.splitter-pane' }),
    pane2: el =>
      [...el.querySelectorAll(':scope > .splitter-pane')].at(-1) as Element,
  },
  ...(collapsed
    ? {}
    : {
        show: {
          collapsible: { sel: '.splitter-button[aria-expanded]', def: false },
        },
      }),
  when: (p, el) => {
    const panes = [...el.querySelectorAll(':scope > .splitter-pane')];
    if (panes.length !== 2) return false;
    const r = panes[0].getBoundingClientRect(),
      e = el.getBoundingClientRect();
    const size = p.orientation === 'vertical' ? r.height : r.width,
      all = p.orientation === 'vertical' ? e.height : e.width;
    return collapsed
      ? size < 1
      : Math.abs(all - (p.orientation === 'vertical' ? H : W)) < 1 &&
          Math.abs(
            size -
              (p.orientation === 'vertical' ? 0.4 * (H - 12) : 0.3 * (W - 12))
          ) < 1;
  },
  toVariant: p => ({ orientation: p.orientation ?? 'horizontal' }),
  code: (v, p) => ({
    children: (
      <>
        <Splitter.Pane
          label="Files"
          defaultSize={v.orientation === 'vertical' ? 40 : 30}
          collapsible={collapsed || p.on('collapsible')}
          defaultCollapsed={collapsed}
        >
          {collapsed ? 'Pane' : p.slot('pane1')}
        </Splitter.Pane>
        <Splitter.Pane label="Editor">{p.slot('pane2')}</Splitter.Pane>
      </>
    ),
  }),
});
/** Three panes: all but the last keep their size, as people would set them in Figma. */
const fix = (host: HTMLElement) =>
  host.querySelectorAll<HTMLElement>('.splitter').forEach(s => {
    const ps = [...s.children].filter(c =>
        c.classList.contains('splitter-pane')
      ) as HTMLElement[],
      w = ps.map(p => Math.round(p.getBoundingClientRect().width));
    ps.forEach((p, i) => {
      if (i < ps.length - 1) {
        p.style.flex = 'none';
        p.style.width = w[i] + 'px';
      } else p.style.flex = '1 1 0';
    });
  });
const files = ['README.md', 'index.html', 'styles.css', 'app.ts'];
export default kit({
  name: 'Splitter',
  group: 'Layout',
  sets: [
    set(
      'Open',
      'Two panes with a handle between them that people drag to resize. Change the size of the first pane to move the handle. `collapsible` shows its button only while `stepButtons` is true.',
      false
    ),
    set(
      'Collapsed',
      'The splitter with its first pane shut. Only the handle is left at the edge.',
      true
    ),
  ],
  examples: [
    {
      title: 'Files and an editor',
      width: 1000,
      note: 'The left pane is 30 percent of the width. With `stepButtons`, people who cannot drag can click the arrows.',
      render: () => (
        <div className="box p-0" style={{ width: 720 }}>
          <Splitter height={320} stepButtons>
            <Splitter.Pane label="Files" defaultSize={30} minSize={10}>
              <div
                style={{
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {files.map(f => (
                  <p key={f}>{f}</p>
                ))}
              </div>
            </Splitter.Pane>
            <Splitter.Pane label="Editor">
              <div
                style={{
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <Title as="h3" size="5">
                  README.md
                </Title>
                <Content>
                  <p>
                    A small tool that turns meeting notes into tasks. Run it
                    from the command line, or add it to your editor.
                  </p>
                </Content>
              </div>
            </Splitter.Pane>
          </Splitter>
        </div>
      ),
    },
    {
      title: 'Three panes',
      width: 1000,
      note: 'In code a splitter takes more panes, with a handle between each pair. In Figma, put a second splitter in the last pane.',
      render: () => (
        <div className="box p-0">
          <Splitter height={220}>
            <Splitter.Pane label="Inbox" defaultSize={20}>
              <p style={{ padding: 16 }}>Inbox</p>
            </Splitter.Pane>
            <Splitter.Pane label="Messages" defaultSize={30}>
              <p style={{ padding: 16 }}>14 messages</p>
            </Splitter.Pane>
            <Splitter.Pane label="Message">
              <p style={{ padding: 16 }}>Pick a message to read it here.</p>
            </Splitter.Pane>
          </Splitter>
        </div>
      ),
      act: fix,
    },
  ],
  docs: {
    summary:
      'Panes with a handle between them, so people can choose how much room each one gets.',
    anatomy: [
      [
        'pane1',
        'The slot of the first pane. Set its width, or its height when vertical.',
      ],
      [
        'handle',
        'The line with a grip. It is 12 pixels wide, or 24 on a touch screen.',
      ],
      [
        'step buttons',
        'Optional arrows on each side of the handle, and a button that shuts the pane.',
      ],
      ['pane2', 'The slot of the second pane. It fills what is left.'],
    ],
    usage: [
      'With orientation=horizontal the panes sit side by side. With vertical they are one above the other.',
      'Give the splitter a fixed height. Each pane scrolls on its own when its content is taller.',
      '`collapsible` adds the button that shuts the pane, between the two arrows. It shows only with `stepButtons` at true. In code `collapsible` is a prop of the pane.',
      'Use Collapsed for the shut pane. Dragging below half its smallest size gets there.',
    ],
    dos: [
      'Use it where people work in two places at once: a list and its detail, files and an editor.',
      'Turn on `stepButtons` when resizing matters for the work.',
    ],
    donts: [
      "Don't use it on a phone. Show one pane at a time there.",
      "Don't use it for a fixed sidebar. Use Columns or AppFrame.",
    ],
    states: [
      'Hovered and dragged: the line gets thicker and takes the primary color, and so does the grip.',
      'Focused: the same, with the focus ring around the handle.',
      'An arrow is faded when the pane cannot move further that way.',
    ],
    a11y: [
      'Each handle is a separator that takes focus. It is named after its pane, and says its size in percent.',
      'Arrow keys move the handle. With Shift they move ten times as far, Home and End go to the limits, and Enter shuts a collapsible pane.',
      'Dragging alone leaves some people out. The step buttons are there for them, 24 pixels across.',
    ],
    props: ['orientation', 'stepButtons', 'height', 'step'],
  },
});
