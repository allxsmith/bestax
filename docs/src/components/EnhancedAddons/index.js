import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import ADDON_ICONS from './icons';
import styles from './styles.module.css';

const ADDONS = [
  {
    name: 'LinkButton',
    icon: 'linkbutton',
    link: '/docs/api/elements/linkbutton',
    desc: 'A button that dresses like a link — semantics of a button, look of an anchor.',
  },
  {
    name: 'IconButton',
    icon: 'iconbutton',
    link: '/docs/api/elements/iconbutton',
    desc: 'A button that shows only an icon, with a name its types require and a true circle when rounded.',
  },
  {
    name: 'Kbd',
    icon: 'kbd',
    link: '/docs/api/elements/kbd',
    desc: 'Keys and shortcuts drawn as keycaps that follow the text around them, with names for symbols like ⌘.',
  },
  {
    name: 'RingProgress',
    icon: 'ringprogress',
    link: '/docs/api/elements/ringprogress',
    desc: 'A value drawn as a ring, a progress bar or a meter, and several values around one ring in sections.',
  },
  {
    name: 'DescriptionList',
    icon: 'descriptionlist',
    link: '/docs/api/elements/descriptionlist',
    desc: 'Facts about one thing, each a label and its value, stacked on a phone and lined up in two columns from tablet up.',
  },
  {
    name: 'AppFrame',
    icon: 'appframe',
    link: '/docs/api/layout/appframe',
    desc: 'The frame an app’s pages sit in: a sticky header and nav column, a drawer on phones, and a skip link.',
  },
  {
    name: 'SkipLink',
    icon: 'skiplink',
    link: '/docs/api/elements/skiplink',
    desc: 'A “Skip to main content” link that shows when the keyboard reaches it, so nobody has to tab through the navbar.',
  },
  {
    name: 'Affix',
    icon: 'affix',
    link: '/docs/api/components/affix',
    desc: 'Content fixed to a corner of the screen, such as a floating button, over the page and under its menus and modals.',
  },
  {
    name: 'FloatButton',
    icon: 'floatbutton',
    link: '/docs/api/components/floatbutton',
    desc: 'A round button floating in a corner for the main action, with a speed dial of related actions and back to top.',
  },
  {
    name: 'NumberFormatter',
    icon: 'numberformatter',
    link: '/docs/api/elements/numberformatter',
    desc: 'A price, a percentage or a count written the way the locale writes it, with the number itself kept in the markup.',
  },
  {
    name: 'QRCode',
    icon: 'qrcode',
    link: '/docs/api/elements/qrcode',
    desc: 'A link or a setup key as a QR code to scan, drawn in the page with no other package, black on white in both color schemes.',
  },
  {
    name: 'Stat',
    icon: 'stat',
    link: '/docs/api/elements/stat',
    desc: 'A figure with its name, a signed change and a note, and Stats for a row of them as one list that wraps on its own.',
  },
  {
    name: 'Avatar',
    icon: 'avatar',
    link: '/docs/api/components/avatar',
    desc: 'User images with automatic initials and icon fallbacks, in any size or shape.',
  },
  {
    name: 'Badge',
    icon: 'badge',
    link: '/docs/api/components/badge',
    desc: 'Corner status dots and counts overlaid on any element.',
  },
  {
    name: 'Calendar',
    icon: 'calendar',
    link: '/docs/api/form/datetime/calendar',
    desc: 'Months on the page that pick a day or a range, with what each day holds drawn under its number.',
  },
  {
    name: 'Carousel',
    icon: 'carousel',
    link: '/docs/api/components/carousel',
    desc: 'Slide any content with autoplay, drag, arrows, and indicators.',
  },
  {
    name: 'Cascader',
    icon: 'cascader',
    link: '/docs/api/form/cascader',
    desc: 'A form field that picks along a path, one column per level, and shows the whole path once it closes.',
  },
  {
    name: 'CheckboxCard/RadioCard',
    icon: 'choicecard',
    link: '/docs/api/form/checkboxcard',
    desc: 'A checkbox or a radio drawn as a card, with a title and a description, picked wherever you click it.',
  },
  {
    name: 'CodeBlock',
    icon: 'codeblock',
    link: '/docs/api/components/codeblock',
    desc: 'Code under a header with its language and a copy button, with line numbers, diff lines and a highlighter of your choice, streamed in a line at a time.',
  },
  {
    name: 'Collapse',
    icon: 'collapse',
    link: '/docs/api/components/collapse',
    desc: 'Smoothly expanding panels for accordions and FAQs.',
  },
  {
    name: 'ColorPicker/ColorSwatch',
    icon: 'colorpicker',
    link: '/docs/api/form/colorpicker',
    desc: 'A field and a panel for choosing a color by keyboard or pointer, in HSL, hex or RGB, with alpha and the page’s theme colors as swatches, and a chip to show one.',
  },
  {
    name: 'Combobox',
    icon: 'combobox',
    link: '/docs/api/form/combobox',
    desc: 'A field with a list to pick from: give it your data for a searchable select or tags, or build it from parts for a server search.',
  },
  {
    name: 'Command',
    icon: 'command',
    link: '/docs/api/components/command',
    desc: 'A search over things to do that runs the top match on Enter, inline or as a ⌘K palette.',
  },
  {
    name: 'ContextMenu',
    icon: 'contextmenu',
    link: '/docs/api/components/contextmenu',
    desc: 'Menus of actions that open where you right-click, or long press on a touch screen.',
  },
  {
    name: 'DataTable',
    icon: 'datatable',
    link: '/docs/api/components/datatable',
    desc: 'A table people can sort, search, page through and pick rows from, on Bulma’s own table, and download as CSV.',
  },
  {
    name: 'Dialog',
    icon: 'dialog',
    link: '/docs/api/components/dialog',
    desc: 'Confirmation and alert dialogs with customizable actions.',
  },
  {
    name: 'Dropzone',
    icon: 'dropzone',
    link: '/docs/api/form/dropzone',
    desc: 'An area to drop files on or click to pick them, which checks each one, lists the chosen files and puts them in your form.',
  },
  {
    name: 'EmptyState',
    icon: 'emptystate',
    link: '/docs/api/components/emptystate',
    desc: 'What a list or a search shows when there is nothing in it, with a real heading and a way forward.',
  },
  {
    name: 'EventCalendar',
    icon: 'eventcalendar',
    link: '/docs/api/components/eventcalendar',
    desc: 'Events on a month, a week or a day, with a time grid, all-day bars and a line at the current time.',
  },
  {
    name: 'Fieldset',
    icon: 'fieldset',
    link: '/docs/api/form/fieldset',
    desc: 'A section of a form named by its legend, bordered, filled or plain, that one disabled switches off as a whole.',
  },
  {
    name: 'Flex/Center',
    icon: 'flex',
    link: '/docs/api/layout/flex',
    desc: 'A flex container with the flex properties as props, and one that centers its content on both axes.',
  },
  {
    name: 'HoverCard',
    icon: 'hovercard',
    link: '/docs/api/components/hovercard',
    desc: 'Previews on links and buttons that open on hover or keyboard focus, and that the pointer can reach.',
  },
  {
    name: 'Lightbox',
    icon: 'lightbox',
    link: '/docs/api/components/lightbox',
    desc: 'Photos shown one at a time over the page, opened from their thumbnails, with previous and next, captions and zoom.',
  },
  {
    name: 'Loading',
    icon: 'loading',
    link: '/docs/api/components/loading',
    desc: 'Spinner overlays for full pages or single containers.',
  },
  {
    name: 'PasswordInput',
    icon: 'passwordinput',
    link: '/docs/api/form/passwordinput',
    desc: 'A password field with a button inside it that shows what was typed, as an eye or as the words Show and Hide.',
  },
  {
    name: 'PinInput',
    icon: 'pininput',
    link: '/docs/api/form/pininput',
    desc: 'A one-time code or a PIN as a row of boxes, all in one real input, so paste and autofill from a text message just work.',
  },
  {
    name: 'Popover',
    icon: 'popover',
    link: '/docs/api/components/popover',
    desc: 'Click-to-open panels for filters, share options, and inline edits, anchored to their trigger.',
  },
  {
    name: 'Reveal',
    icon: 'reveal',
    link: '/docs/api/components/reveal',
    desc: 'Scroll-triggered entrance animations, solo or cascading, that respect reduced motion.',
  },
  {
    name: 'ScrollArea',
    icon: 'scrollarea',
    link: '/docs/api/components/scrollarea',
    desc: 'Content that scrolls on the native scrollbars in Bulma colors, and that a keyboard can reach.',
  },
  {
    name: 'Sidebar',
    icon: 'sidebar',
    link: '/docs/api/components/sidebar',
    desc: 'Slide-out navigation panels from either edge.',
  },
  {
    name: 'Splitter',
    icon: 'splitter',
    link: '/docs/api/layout/splitter',
    desc: 'Panes with a handle between each pair to drag or move by keyboard, and panes that collapse.',
  },
  {
    name: 'Stack/Group',
    icon: 'stack',
    link: '/docs/api/layout/stack',
    desc: 'A column and a row of any components, spaced by Bulma’s block spacing alone, with no margins to undo.',
  },
  {
    name: 'Steps',
    icon: 'steps',
    link: '/docs/api/components/steps',
    desc: 'Multi-step progress for wizards and checkouts.',
  },
  {
    name: 'TableOfContents',
    icon: 'tableofcontents',
    link: '/docs/api/components/tableofcontents',
    desc: 'A long page’s sections as real links in Bulma’s menu look, marking the one being read.',
  },
  {
    name: 'TimeGrid',
    icon: 'timegrid',
    link: '/docs/api/form/datetime/timegrid',
    desc: 'A grid of time slots where one is picked, for a booking flow’s free times, with the booked ones shown disabled.',
  },
  {
    name: 'Timeline',
    icon: 'timeline',
    link: '/docs/api/components/timeline',
    desc: 'Events in the order they happened, or progress that is read out as words.',
  },
  {
    name: 'Toast',
    icon: 'toast',
    link: '/docs/api/components/toast',
    desc: 'Brief stacking notifications with a programmatic API.',
  },
  {
    name: 'Tooltip',
    icon: 'tooltip',
    link: '/docs/api/components/tooltip',
    desc: 'Hover hints in any direction and color.',
  },
  {
    name: 'Tour',
    icon: 'tour',
    link: '/docs/api/components/tour',
    desc: 'A walk through an interface one element at a time, each step a dialog beside it with a spotlight on it.',
  },
  {
    name: 'TreeSelect',
    icon: 'treeselect',
    link: '/docs/api/form/treeselect',
    desc: 'A form field whose options are a tree, which picks one item or checks a branch at a time, with search if you want it.',
  },
  {
    name: 'TreeView',
    icon: 'treeview',
    link: '/docs/api/components/treeview',
    desc: 'A tree of items you browse and pick from, like a file explorer, with checkboxes and mixed parents if you want them.',
  },
];

function FadeIn({ children, index }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={clsx(styles.fadeIn, visible && styles.visible)}
      style={{ transitionDelay: `${(index % 3) * 60}ms` }}
    >
      {children}
    </div>
  );
}

export default function EnhancedAddons() {
  return (
    <section className={styles.section}>
      <div className="container">
        <p className={styles.eyebrow}>Beyond Bulma</p>
        <Heading as="h2" className={styles.heading}>
          Enhanced Add-Ons
        </Heading>
        <p className={styles.subtitle}>
          Original Bestax-Bulma components that go beyond the Bulma spec — built
          with the same props, helpers, and theming as everything else.
        </p>
        <div className={styles.grid}>
          {ADDONS.map((addon, i) => {
            const Icon = ADDON_ICONS[addon.icon];
            return (
              <FadeIn key={addon.name} index={i}>
                <Link to={addon.link} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <div className={styles.iconChip}>
                      <Icon />
                    </div>
                    <Heading as="h3" className={styles.cardTitle}>
                      {addon.name}
                    </Heading>
                  </div>
                  <p className={styles.cardDesc}>{addon.desc}</p>
                </Link>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
