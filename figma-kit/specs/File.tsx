import { File, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet } from 'kit';
const C = ['default', ...COLORS, 'black', 'dark', 'light', 'white'] as const,
  SIZES = ['normal', 'small', 'medium', 'large'] as const,
  BOOL = ['false', 'true'] as const;
const size = (v: string) => (v === 'normal' ? undefined : val(v));
const icons = {
  iconLeft: <Icon name="upload" />,
  iconRight: <Icon name="chevron-down" />,
};
const cta = (el: Element) => el.querySelector('.file-cta');
const words = (el: Element) => el.querySelector('.file-cta .file-label');
const ICON = '.file-icon, [data-kit-name^="icon-"]';
const left = (el: Element) => {
  const i = cta(el)?.firstElementChild;
  return i?.matches(ICON) ? i : null;
};
const right = (el: Element) => {
  const i = cta(el)?.lastElementChild;
  return i?.matches(ICON) ? i : null;
};
/** The space after an icon goes in a box with it, so it leaves with the icon. */
const draw = (h: HTMLElement) => {
  h.querySelectorAll<HTMLElement>('.file-icon').forEach(i => {
    const s = getComputedStyle(i),
      w = document.createElement('span');
    w.dataset.kitName = i.previousElementSibling ? 'icon-right' : 'icon-left';
    w.style.cssText = `display:flex;justify-content:center;align-self:${getComputedStyle(i.parentElement!).flexDirection === 'column' ? 'stretch' : 'auto'};padding:0 ${s.marginRight} ${s.marginBottom} ${s.marginLeft}`;
    i.before(w);
    w.append(i);
    i.style.margin = '0';
  });
};
const named = (el: Element) => !!el.querySelector('.file-name');
const base = {
  of: File,
  at: '.file',
  root: (h: HTMLElement) => h.querySelector('.file'),
  act: draw,
  text: { buttonLabel: words },
  show: { hasIconLeft: left, hasIconRight: { sel: right, def: false } },
  swap: { iconLeft: left, iconRight: right },
};
const name = { text: { ...base.text, fileName: '.file-name' } };
const full = (p: any) => !!(p.isFullwidth ?? p.isFullWidth);
const coded: KitSet['code'] = (v, p) => ({
  buttonLabel: p.text('buttonLabel', 'Choose a file…'),
  ...(!v.state && {
    fileName:
      v.hasName === 'false'
        ? (p.none('fileName'), undefined)
        : p.text('fileName'),
  }),
});
export default kit({
  name: 'File',
  group: 'Form',
  sets: [
    {
      ...base,
      ...name,
      name: 'Form/File',
      code: coded,
      description:
        'A button that opens the file picker, with the name of the chosen file beside it.',
      axes: { color: C, size: SIZES, hasName: BOOL },
      render: v => (
        <File
          {...icons}
          color={val(v.color)}
          size={size(v.size)}
          hasName={v.hasName === 'true'}
          fileName="resume.pdf"
        />
      ),
      when: (p, el) => !p.isBoxed && !full(p) && !(p.isRight && named(el)),
      toVariant: (_, el) => ({ hasName: String(named(el)) }),
    },
    {
      ...base,
      ...name,
      name: 'Form/File/Boxed',
      code: coded,
      description:
        'The isBoxed prop: a taller button with the icon on top and the file name below.',
      axes: { color: C, size: SIZES, hasName: BOOL },
      render: v => (
        <File
          {...icons}
          isBoxed
          color={val(v.color)}
          size={size(v.size)}
          hasName={v.hasName === 'true'}
          fileName="resume.pdf"
        />
      ),
      when: p => !!p.isBoxed && !full(p),
      toVariant: (_, el) => ({ hasName: String(named(el)) }),
    },
    {
      ...base,
      ...name,
      name: 'Form/File/Right',
      code: coded,
      description:
        'The isRight prop with a file name: the button comes after the name.',
      axes: { color: C, size: SIZES },
      render: v => (
        <File
          {...icons}
          isRight
          hasName
          color={val(v.color)}
          size={size(v.size)}
          fileName="resume.pdf"
        />
      ),
      when: (p, el) => !!p.isRight && !p.isBoxed && !full(p) && named(el),
    },
    {
      ...base,
      ...name,
      name: 'Form/File/Fullwidth',
      code: coded,
      description:
        'The isFullwidth prop: it fills its container, and the name takes the room that is left.',
      width: 360,
      axes: { color: C, isBoxed: BOOL, hasName: BOOL },
      render: v => (
        <File
          {...icons}
          isFullwidth
          color={val(v.color)}
          isBoxed={v.isBoxed === 'true'}
          hasName={v.hasName === 'true'}
          fileName="resume.pdf"
        />
      ),
      when: p => full(p) && !p.size && !p.isRight,
      toVariant: (_, el) => ({ hasName: String(named(el)) }),
    },
    {
      ...base,
      name: 'Form/File/States',
      code: coded,
      description: 'Under the pointer, pressed, and with keyboard focus.',
      axes: { color: C, state: ['hovered', 'active', 'focused'] },
      render: v => <File {...icons} color={val(v.color)} />,
      force: v =>
        v.state === 'focused'
          ? { '.file-input': ['focus', 'focus-visible'] }
          : v.state === 'active'
            ? { '.file-label': ['hover', 'active'] }
            : { '.file-label': ['hover'] },
      when: () => false,
    },
  ],
  examples: [
    {
      title: 'Before and after choosing',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <File
            label="Resume"
            hasName
            iconLeft={<Icon name="upload" />}
            message="PDF, up to 5 MB."
          />
          <File
            label="Cover letter"
            hasName
            fileName="cover-letter.pdf"
            iconLeft={<Icon name="upload" />}
          />
        </div>
      ),
    },
    {
      title: 'Full width, with an error',
      render: () => (
        <File
          label="Invoice"
          isFullwidth
          hasName
          fileName="invoice-0231.heic"
          color="danger"
          iconLeft={<Icon name="upload" />}
          message="This type of file can't be read. Use a PDF, PNG or JPG."
          messageColor="danger"
        />
      ),
    },
    {
      title: 'Boxed',
      render: () => (
        <File
          label="Cover picture"
          isBoxed
          color="link"
          buttonLabel="Choose a picture…"
          iconLeft={<Icon name="image" />}
        />
      ),
    },
  ],
  docs: {
    summary: 'Asks for a file from the device.',
    anatomy: [
      [
        'cta',
        'The button. Its text is `buttonLabel`, and it can hold an icon on either side.',
      ],
      [
        'name',
        'The name of the chosen file. Set `hasName` to true once a file is chosen.',
      ],
    ],
    usage: [
      'Choose the set: File, Boxed with the icon on top, Right with the button last, Fullwidth to fill the form. States holds the pointer, pressed and focus pictures.',
      'In code, no name shows until a file is picked, even with `hasName`. Show both pictures in a flow.',
      'For `isCentered`, center the instance in its container.',
      'Put a label above and help text below with Field, as in the examples.',
      'For a large drop area, use Dropzone.',
    ],
    dos: [
      'Say which types and what size are accepted, before someone chooses.',
      'Keep the name of the chosen file in view.',
    ],
    donts: ["Don't rename the button to Upload when it only chooses the file."],
    states: [
      'hovered and active darken the button. focused is the keyboard focus ring, drawn inside the button. None of them is a prop.',
      'With several files, the name says how many, such as "3 files".',
    ],
    a11y: [
      'The whole control is one label for a native file input. A click, Enter or Space opens the picker.',
      'A file can also be dropped on it.',
      'The file name is read out as part of the name of the input.',
      'With a message, the danger color also marks the input as invalid.',
    ],
  },
});
