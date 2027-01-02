import { Link, Paragraph, Box, Title } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
/** A link that stands on its own becomes an instance. One inside a sentence stays part of that text, so the sentence can wrap. */
const alone = (p: any, el: Element) => {
  const s = getComputedStyle(el),
    par = el.parentElement;
  if (!par || el.children.length || !el.textContent?.trim()) return false;
  if (
    !/^[3-9]00$/.test(s.fontWeight) ||
    (s.fontSize === '16px' && s.lineHeight !== '24px') ||
    s.fontStyle !== 'normal' ||
    s.textTransform !== 'none' ||
    !/^(inline|block|inline-block)$/.test(s.display) ||
    s.position !== 'static' ||
    s.letterSpacing !== 'normal' ||
    s.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
    parseFloat(s.paddingLeft) +
      parseFloat(s.paddingTop) +
      parseFloat(s.borderTopWidth) +
      parseFloat(s.borderBottomWidth) >
      0 ||
    !/^(none|underline)$/.test(s.textDecorationLine)
  )
    return false;
  if (
    s.display === 'block' &&
    !/flex|grid/.test(getComputedStyle(par).display) &&
    !/^(start|left)$/.test(s.textAlign)
  )
    return false;
  if (!/flex|grid/.test(getComputedStyle(par).display))
    for (const c of par.childNodes) {
      if (c === el) continue;
      if (c.nodeType === 3 && c.textContent?.trim()) return false;
      if (
        c.nodeType === 1 &&
        /^(inline|contents)/.test(getComputedStyle(c as Element).display)
      )
        return false;
    }
  if (s.display === 'inline')
    (el as HTMLElement).style.display = 'inline-block'; // the same place, measured with its whole line
  return true;
};
export default kit({
  name: 'Link',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Link',
      of: Link,
      when: alone,
      description: 'Text that goes to another page or place.',
      axes: {
        textTransform: ['default', 'underlined'],
        state: ['default', 'hovered', 'focused'],
      },
      render: v => (
        <Link
          href="#"
          textTransform={val(v.textTransform)}
          style={{ display: 'inline-block' }}
        >
          <span>Link</span>
        </Link>
      ),
      force: v => ({
        ':root':
          v.state === 'hovered'
            ? ['hover']
            : v.state === 'focused'
              ? ['focus', 'focus-visible']
              : [],
      }),
      text: { children: el => el.querySelector('span') ?? el },
      toVariant: (p, el) => ({
        state: 'default',
        textTransform:
          getComputedStyle(el).textDecorationLine === 'underline'
            ? 'underlined'
            : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'In a sentence',
      note: 'Inside running text a link is underlined, so it does not depend on color alone.',
      render: () => (
        <Paragraph>
          Your export is ready.{' '}
          <Link href="#" textTransform="underlined">
            Download the file
          </Link>{' '}
          or find it later under Reports.
        </Paragraph>
      ),
    },
    {
      title: 'On its own',
      note: 'A link that stands apart from text needs no underline.',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="2">
            Invoices
          </Title>
          <Paragraph mb="3">
            Your last invoice was sent on February 1.
          </Paragraph>
          <div>
            <Link href="#">See all invoices</Link>
          </div>
        </Box>
      ),
    },
    {
      title: 'Footer links',
      render: () => (
        <div style={{ display: 'flex', gap: 24 }}>
          <Link href="#">About</Link>
          <Link href="#">Pricing</Link>
          <Link href="#">Help</Link>
          <Link href="#">Privacy</Link>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'Text that takes people to another page, or to another place on this one.',
    anatomy: [
      ['text', 'The `children` property, in the link text color.'],
      ['focus-ring', 'The 2 pixel ring around a link that has keyboard focus.'],
    ],
    usage: [
      'Set `textTransform` to underlined when the link is part of a sentence.',
      'Inside a paragraph, style the words in the text layer instead of placing this component, so the text still wraps.',
      'For a link in the color of the text around it, bind its fill to a text variable. In code that is `textColor="inherit"`.',
      'For a link that looks like a button, use LinkButton.',
    ],
    dos: [
      'Say where the link goes: "See all invoices".',
      'Say so when a link opens a new tab.',
    ],
    donts: [
      'Don\'t write "click here" or "read more" on its own.',
      "Don't use a link for an action such as save or delete. Use Button.",
    ],
    states: [
      'hovered looks the same as default. Only the pointer changes to a hand.',
      'focused shows the focus ring. It appears for keyboard users, not on a mouse click.',
      '`isActive` marks the page people are on for screen readers. A plain link does not look different with it. Menu and Navbar items do.',
    ],
    a11y: [
      'The link text has to make sense on its own, since screen readers can list all the links on a page.',
      'A link inside a sentence needs the underline, because color alone is not enough to tell it from the text.',
      'Tab moves to a link and Enter follows it.',
      'The current page is announced when `isActive` is set.',
    ],
    props: ['children', 'isActive', 'as', 'textColor', 'bgColor'],
  },
});
