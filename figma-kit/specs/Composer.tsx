import { Select, Switch } from '@allxsmith/bestax-bulma';
import { Composer } from '@allxsmith/bestax-ai';
import { kit } from 'kit';
const file = (name: string, type: string, bytes: number) =>
  new File([new Uint8Array(bytes)], name, { type });
const FILES = [
  file('quarterly-report.pdf', 'application/pdf', 1_284_000),
  file('budget.csv', 'text/csv', 48_200),
];
const TYPED: Record<string, string> = Object.fromEntries(
  ['typing', 'files', 'rejected', 'disabled'].map(k => [
    k,
    'Summarize these and list what changed',
  ])
); // one text property, so one default
const noop = () => {};
const data = (f: File) => {
  const d = new DataTransfer();
  d.items.add(f);
  return d;
};
/** The buttons hold drawings of their own, which Button has no property for. */
const raw = (h: Element) => {
  h.querySelectorAll(
    '.composer-attach, .composer-submit, .composer-input'
  ).forEach(e => {
    e.setAttribute('data-kit-raw', '');
    if (e.matches('.composer-submit') && h.querySelector('.composer-toolbar'))
      (e as HTMLElement).style.marginInlineStart = '0';
  });
  /* the toolbar already fills the row */ h.querySelectorAll<HTMLElement>(
    '.composer-attachments .file-card'
  ).forEach(e => {
    if (!e.style.width)
      e.style.width = `${e.getBoundingClientRect().width + 3}px`;
  });
}; // Figma's letters are a little wider, which cut a name that just fits
const act = async (h: HTMLElement, v: Record<string, string>) => {
  // the room between the two buttons stays when the toolbar is turned off
  const t = h.querySelector<HTMLElement>('.composer-toolbar')!,
    room = document.createElement('div');
  room.style.cssText = 'flex:1 1 auto;min-width:0;display:flex';
  room.dataset.kitName = 'room';
  t.before(room);
  room.append(t);
  const root = h.querySelector('.composer')!;
  if (v.state === 'dragging')
    root.dispatchEvent(
      new DragEvent('dragenter', {
        bubbles: true,
        cancelable: true,
        dataTransfer: data(FILES[0]),
      })
    );
  if (v.state === 'rejected')
    root.dispatchEvent(
      new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: data(
          file('holiday-video.mov', 'video/quicktime', 6_200_000)
        ),
      })
    );
  await new Promise(r => setTimeout(r, 30));
  raw(h);
};
export default kit({
  name: 'Composer',
  group: 'AI kit',
  sets: [
    {
      name: 'AI/Composer',
      code: (v, p) => {
        const typed = TYPED[v.state],
          files = v.state === 'files';
        p.none('error', 'files');
        return {
          placeholder: typed ? undefined : p.text('placeholder'),
          defaultValue: typed ? p.text('value') : undefined,
          defaultFiles: files ? () => {} : undefined,
          toolbar: p.slot('toolbar'),
          onStop: v.state === 'streaming' ? () => {} : undefined,
        };
      },
      of: Composer,
      axes: {
        state: [
          'default',
          'hovered',
          'focused',
          'typing',
          'files',
          'streaming',
          'disabled',
          'dragging',
          'rejected',
        ],
      },
      cols: 'none',
      width: 560,
      act,
      render: v => (
        <Composer
          placeholder="Ask anything"
          onSubmit={noop}
          onStop={noop}
          toolbar={
            <div
              data-kit-name="empty"
              style={{ minHeight: 30, minWidth: 30 }}
            />
          }
          accept={v.state === 'rejected' ? 'image/*,.pdf' : undefined}
          defaultValue={TYPED[v.state]}
          defaultFiles={v.state === 'files' ? FILES : undefined}
          isStreaming={v.state === 'streaming'}
          disabled={v.state === 'disabled'}
        />
      ),
      force: v =>
        v.state === 'hovered'
          ? { '.composer-box': ['hover'] }
          : v.state === 'focused' || v.state === 'typing'
            ? { '.composer-box': ['focus-within'] }
            : undefined,
      text: {
        placeholder: r => {
          const t = r.querySelector('textarea');
          return t && !t.value ? t : null;
        },
        value: r => {
          const t = r.querySelector('textarea');
          return t?.value ? t : null;
        },
        error: '.composer-rejections .help',
      },
      show: { allowFiles: '.composer-attach' },
      slots: { toolbar: '.composer-toolbar', files: '.composer-attachments' },
      toVariant: (p, el) => ({
        state: p.disabled
          ? 'disabled'
          : p.isStreaming
            ? 'streaming'
            : el.querySelector('.composer-attachments')
              ? 'files'
              : el.querySelector('textarea')?.value
                ? 'typing'
                : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'With tools in the toolbar',
      note: 'A switch and a menu sit between the paper clip and the send button.',
      width: 900,
      act: raw,
      render: () => (
        <Composer
          placeholder="Ask anything"
          toolbar={
            <>
              <Switch size="small" defaultChecked>
                Search the web
              </Switch>
              <Select size="small" aria-label="Model" defaultValue="Thorough">
                <option>Fast</option>
                <option>Thorough</option>
              </Select>
            </>
          }
        />
      ),
    },
    {
      title: 'Files that upload as they are added',
      width: 900,
      act: raw,
      render: () => (
        <Composer
          placeholder="Ask anything"
          defaultValue="Which of these has the newer figures?"
          defaultFiles={FILES}
          fileCardProps={f =>
            f.name === 'budget.csv' ? { isUploading: true, progress: 75 } : {}
          }
        />
      ),
    },
  ],
  docs: {
    summary:
      'The box where someone writes a message to a model and sends it, with files.',
    anatomy: [
      [
        'box',
        'The border, which takes the focus ring when the text box has focus.',
      ],
      ['files', 'The attached files, as FileCards, in the `files` slot.'],
      ['text box', 'Starts at one line and grows to eight, then scrolls.'],
      ['file button', 'Opens the file picker. Turn it off with `allowFiles`.'],
      ['toolbar', 'Room for your own controls, in the `toolbar` slot.'],
      ['submit button', 'Send, or Stop while a reply arrives.'],
    ],
    usage: [
      'Place it under the thread, at the same width as the messages.',
      'Put switches, menus and a counter in the toolbar. Keep them small.',
      'For a longer draft, type into `value`. The box grows with the text.',
      'In code `submitKey` sets whether Enter sends, or Ctrl or Cmd with Enter.',
    ],
    dos: [
      'Write a placeholder that says what can be asked.',
      'Say which files are accepted when one is refused.',
    ],
    donts: [
      "Don't add a second send button.",
      "Don't rely on the placeholder as the only name of the box.",
    ],
    states: [
      'default is empty, so Send is unavailable until there is something to send.',
      "hovered, focused and typing are the browser's own states. typing shows a draft with Send available.",
      'streaming is `isStreaming`: the submit button becomes Stop.',
      'dragging shows while a file is held over the box. rejected shows the words for a file it did not take.',
      'disabled is the `disabled` prop.',
    ],
    a11y: [
      'The text box is named Message in code, or by your own label.',
      'Enter sends and Shift with Enter adds a line.',
      'With nothing to send, Send stays in the tab order and says it is unavailable.',
      "Each file's remove button is named for the file, and attaching, removing and refusing a file are announced.",
      'A refusal is words under the box, not only a color.',
    ],
    props: [
      'value',
      'files',
      'isStreaming',
      'onStop',
      'submitKey',
      'minRows',
      'maxRows',
      'toolbar',
      'allowFiles',
      'accept',
      'maxSize',
      'maxFiles',
      'disabled',
    ],
  },
});
