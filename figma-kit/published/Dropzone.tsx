import { Dropzone, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const C = ['default', ...COLORS, 'black', 'dark', 'light', 'white'] as const,
  SIZES = ['normal', 'small', 'medium', 'large'] as const;
const size = (v?: string) => (!v || v === 'normal' ? undefined : val(v));
const file = (name: string, bytes: number, type = 'application/pdf') => {
  const f = new File(['x'], name, { type, lastModified: 1 });
  Object.defineProperty(f, 'size', { value: bytes });
  return f;
};
const ONE = [file('report.pdf', 248_000)];
/** The space around a part that can be turned off goes in a box with it, so it leaves with the part. */
const draw = (h: HTMLElement) => {
  (
    [
      ['.dropzone-hint', 'hint'],
      ['.dropzone-list', 'file-list'],
      ['.dropzone-rejections', 'rejections'],
    ] as const
  ).forEach(([q, name]) => {
    const e = h.querySelector<HTMLElement>(q);
    if (!e) return;
    const w = document.createElement('div');
    w.dataset.kitName = name;
    w.style.paddingTop = getComputedStyle(e).marginTop;
    e.before(w);
    w.append(e);
    e.style.margin = '0';
    e.querySelector<HTMLElement>('p')?.style.setProperty('margin-top', '0');
  });
  h.querySelectorAll<HTMLElement>('.file-cta .file-label').forEach(l => {
    l.style.display = 'block';
  });
  h.querySelectorAll<HTMLElement>('.file-icon').forEach(i => {
    const s = getComputedStyle(i),
      w = document.createElement('span');
    w.dataset.kitName = 'icon';
    w.style.cssText = `display:flex;justify-content:center;padding:0 ${s.marginRight} ${s.marginBottom} ${s.marginLeft}`;
    i.before(w);
    w.append(i);
    i.style.margin = '0';
  });
};
/** The lines that say why a file was refused. They come after a drop, so they are put in here. */
const refuse = (h: HTMLElement, lines: string[]) => {
  const z = h.querySelector('.dropzone');
  if (!z || z.querySelector('.dropzone-rejections')) return;
  const d = document.createElement('div');
  d.className = 'dropzone-rejections';
  lines.forEach(t => {
    const p = document.createElement('p');
    p.className = 'help is-danger';
    p.textContent = t;
    d.append(p);
  });
  z.append(d);
};
const look = (h: HTMLElement, v: Record<string, string>) => {
  const z = h.querySelector('.dropzone')!;
  if (v.state === 'dragOver') z.classList.add('is-dragover');
  if (v.state === 'reject') z.classList.add('is-drag-reject');
  refuse(h, ['photo.heic: only PDF files']);
  draw(h);
};
const stateOf = (_: any, el: Element) => ({
  state: el.matches('.is-disabled')
    ? 'disabled'
    : el.matches('.is-dragover')
      ? 'dragOver'
      : el.matches('.is-drag-reject')
        ? 'reject'
        : 'default',
});
const part = (name: string, q: string) => (el: Element) =>
  el.querySelector(`[data-kit-name="${name}"]`) ?? el.querySelector(q);
const icon = (el: Element) =>
  el.querySelector('[data-kit-name="icon"], .file-icon');
export default kit({
  name: 'Dropzone',
  group: 'Form',
  sets: [
    {
      name: 'Form/Dropzone/File',
      code: 'Dropzone draws a row for each item of `files`.',
      of: Dropzone,
      at: '.dropzone-item',
      root: h => h.querySelector('.dropzone-item'),
      width: 360,
      description:
        'One chosen file, with its size and a button that removes it.',
      render: () => <Dropzone aria-label="Files" files={ONE} />,
      text: { name: '.dropzone-name', size: '.dropzone-size' },
      show: { remove: '.delete' },
    },
    {
      name: 'Form/Dropzone',
      code: (_v, p) => {
        p.none('rejection', 'hasRejection', 'files');
        return {
          buttonLabel: p.text('buttonLabel', 'Choose or drop files'),
          files: p.on('hasFiles') ? () => {} : undefined,
          onFilesChange: p.on('hasFiles') ? () => {} : undefined,
        };
      },
      of: Dropzone,
      at: '.dropzone',
      root: h => h.querySelector('.dropzone'),
      width: 360,
      description:
        'An area to drop files on. A click opens the file picker. Under it, the files that were chosen.',
      axes: {
        color: C,
        size: SIZES,
        state: [
          'default',
          'hovered',
          'focused',
          'dragOver',
          'reject',
          'disabled',
        ],
      },
      render: v => (
        <Dropzone
          aria-label="Files"
          multiple
          icon={<Icon name="upload" />}
          hint="PDF, up to 5 MB each."
          color={val(v.color)}
          size={size(v.size)}
          disabled={v.state === 'disabled'}
          files={ONE}
        />
      ),
      act: look,
      force: v =>
        v.state === 'hovered'
          ? { '.file > .file-label': ['hover'] }
          : v.state === 'focused'
            ? { '.file-input': ['focus', 'focus-visible'] }
            : undefined,
      toVariant: stateOf,
      text: {
        buttonLabel: '.file-cta .file-label',
        hint: '.dropzone-hint',
        rejection: '.dropzone-rejections p',
      },
      show: {
        hasIcon: icon,
        hasHint: part('hint', '.dropzone-hint'),
        hasFiles: { sel: part('file-list', '.dropzone-list'), def: false },
        hasRejection: {
          sel: part('rejections', '.dropzone-rejections'),
          def: false,
        },
      },
      swap: { icon },
      slots: { files: '.dropzone-list' },
    },
  ],
  examples: [
    {
      title: 'Attachments',
      note: 'Chosen files are listed under the area, each with its own button to remove it.',
      render: () => (
        <Dropzone
          label="Attachments"
          multiple
          icon={<Icon name="upload" />}
          hint="Up to 5 files, 10 MB each."
          files={[
            file('floor-plan.pdf', 2_400_000),
            file('measurements.xlsx', 86_000),
          ]}
        />
      ),
    },
    {
      title: 'One picture',
      note: 'Say in the label what to drop.',
      render: () => (
        <Dropzone
          label="Cover picture"
          icon={<Icon name="images" />}
          buttonLabel="Choose or drop a picture"
          hint="JPG or PNG, at least 1200 px wide."
        />
      ),
    },
    {
      title: 'A file that was refused',
      note: 'The line says which file and why. The other files stay.',
      render: () => (
        <Dropzone
          label="Receipts"
          multiple
          icon={<Icon name="upload" />}
          hint="PDF only."
          files={[file('receipt-0412.pdf', 132_000)]}
        />
      ),
      act: h => refuse(h, ['receipt-0413.heic: only PDF files']),
    },
    {
      title: 'With an error',
      render: () => (
        <Dropzone
          label="Signed contract"
          color="danger"
          messageColor="danger"
          icon={<Icon name="upload" />}
          message="Add the signed contract to continue."
        />
      ),
    },
  ],
  docs: {
    summary:
      'A large area that takes files: dropped on it, pasted, or chosen with a click.',
    anatomy: [
      [
        'zone',
        'The area with a dashed edge. Its text is `buttonLabel`, and an icon can sit above it. Turn that off with `hasIcon`.',
      ],
      [
        'hint',
        'What is accepted: types, size and how many. In code it is `hint`.',
      ],
      ['file list', 'The chosen files, each a Form/Dropzone/File.'],
      ['rejection', 'Why a file was refused, one line for each.'],
    ],
    usage: [
      'Turn on `hasFiles` to show the list, and put one Form/Dropzone/File for each file in the `files` slot.',
      'Turn on `hasRejection` for the line about a refused file.',
      'Put a label above and help text below with Field, as in the examples.',
      'For one file in a form with little room, use File.',
    ],
    dos: [
      'Say which types and what size are accepted, before someone chooses.',
      'Keep the files in view, so people can check and remove them.',
    ],
    donts: [
      'Don\'t say only "Drop files here". On a phone nobody can drop.',
      "Don't clear the good files when one is refused.",
    ],
    states: [
      'dragOver is a file held over the area. The dashed edge turns solid and takes the primary color.',
      'reject is a file held over it that is not accepted. The edge is solid and red.',
      'hovered and focused are the pointer and the keyboard. disabled is the `disabled` prop, and hides the remove buttons.',
    ],
    a11y: [
      'It is a native file input. A click, Enter or Space opens the picker, so nobody has to drag.',
      'The hint and the refused files are read with it.',
      'Files that are added, refused or removed are said out loud by a screen reader.',
      'Each remove button has the name of its file.',
      'The edge turns solid while dragging, so the state shows without color.',
    ],
  },
});
