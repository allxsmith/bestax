import {
  Content,
  Box,
  Strong,
  Link,
  Code,
  Paragraph,
  UnorderedList,
  OrderedList,
  ListItem,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import type { ReactNode } from 'react';
const SIZES = ['normal', 'small', 'medium', 'large'];
/** A heading as Content draws it. In code it is a plain h1 to h6. */
const Heading = ({
  level,
  children,
}: {
  level: string;
  size?: string;
  children: ReactNode;
}) => {
  const H = level as 'h1';
  return (
    <H>
      <span>{children}</span>
    </H>
  );
};
/** A quote as Content draws it. In code it is a plain blockquote. */
const Quote = ({ children }: { size?: string; children: ReactNode }) => (
  <blockquote>
    <span>{children}</span>
  </blockquote>
);
const label = (el: Element) => el.querySelector('span') ?? el;
const sample = (size: string) => (
  <>
    <Heading level="h1" size={size}>
      Getting started
    </Heading>
    <Paragraph>
      Set up your workspace in a few minutes. You can change all of this later.
    </Paragraph>
    <Heading level="h2" size={size}>
      Before you begin
    </Heading>
    <UnorderedList>
      <ListItem>An email address for the team</ListItem>
      <ListItem>A name for the workspace</ListItem>
      <ListItem>A logo, if you have one</ListItem>
    </UnorderedList>
    <Heading level="h3" size={size}>
      Steps
    </Heading>
    <OrderedList>
      <ListItem>Create the workspace</ListItem>
      <ListItem>Invite your team</ListItem>
      <ListItem>Choose who can edit</ListItem>
    </OrderedList>
    <Quote size={size}>
      Invite one person first. It is easier to fix a setting for two people than
      for twenty.
    </Quote>
    <Heading level="h4" size={size}>
      What each role can do
    </Heading>
    <table>
      <thead>
        <tr>
          <th>Role</th>
          <th>Can edit</th>
          <th>Can invite</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Owner</td>
          <td>Yes</td>
          <td>Yes</td>
        </tr>
        <tr>
          <td>Member</td>
          <td>Yes</td>
          <td>No</td>
        </tr>
        <tr>
          <td>Guest</td>
          <td>No</td>
          <td>No</td>
        </tr>
      </tbody>
    </table>
  </>
);
/** An instance looks exactly like one of the sizes: no fill, no padding, one of the four text sizes. */
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
    parseFloat(s.paddingTop) + parseFloat(s.paddingLeft) === 0 &&
    ['12px', '16px', '20px', '24px'].includes(s.fontSize) &&
    s.display === 'block' &&
    !p.textSize
  );
};
export default kit({
  name: 'Content',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Content/Heading',
      code: (v, p) => {
        const H = v.level as 'h1';
        return <H>{p.text('children')}</H>;
      },
      of: Heading,
      width: 400,
      gap: 32,
      cols: 'size',
      description:
        'A heading inside a Content. In code it is a plain h1 to h6.',
      axes: { level: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], size: SIZES },
      render: v => (
        <Content size={v.size as 'normal'}>
          <Heading level={v.level} size={v.size}>
            Opening hours
          </Heading>
        </Content>
      ),
      root: h => h.querySelector('h1,h2,h3,h4,h5,h6'),
      text: { children: label },
    },
    {
      name: 'Elements/Content/Quote',
      code: (_v, p) => <blockquote>{p.text('children')}</blockquote>,
      of: Quote,
      width: 400,
      gap: 32,
      cols: 'size',
      description:
        'A quote inside a Content. In code it is a plain blockquote.',
      axes: { size: SIZES },
      render: v => (
        <Content size={v.size as 'normal'}>
          <Quote size={v.size}>A quote, or a passage to set apart.</Quote>
        </Content>
      ),
      root: h => h.querySelector('blockquote'),
      text: { children: label },
    },
    {
      name: 'Elements/Content',
      of: Content,
      when: asDrawn,
      description:
        'Gives plain headings, lists, quotes and tables the look of an article. size scales all of it.',
      width: 480,
      cols: 'size',
      gap: 48,
      expose: false,
      axes: { size: ['default', 'small', 'normal', 'medium', 'large'] },
      render: v => (
        <Content size={val(v.size)}>
          <div data-kit-slot="" data-kit-name="children">
            {sample(v.size === 'default' ? 'normal' : v.size)}
          </div>
        </Content>
      ),
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
    },
  ],
  examples: [
    {
      title: 'Help article',
      width: 560,
      render: () => (
        <Box>
          <Content>
            <h2>Share a folder</h2>
            <Paragraph>
              Anyone with the link can open the folder. Only people you{' '}
              <Strong>invite</Strong> can change what is in it.
            </Paragraph>
            <OrderedList>
              <ListItem>Open the folder and choose Share.</ListItem>
              <ListItem>Add an email address.</ListItem>
              <ListItem>Pick what the person can do.</ListItem>
            </OrderedList>
            <Paragraph>
              Stuck?{' '}
              <Link href="#" textTransform="underlined">
                Write to support
              </Link>
              .
            </Paragraph>
          </Content>
        </Box>
      ),
    },
    {
      title: 'Small print',
      note: 'The small size suits notes and terms.',
      render: () => (
        <Content size="small">
          <h4>Refunds</h4>
          <Paragraph>You can ask for a refund within 30 days.</Paragraph>
          <UnorderedList>
            <ListItem>Money goes back to the card you used.</ListItem>
            <ListItem>It can take five working days to show.</ListItem>
          </UnorderedList>
        </Content>
      ),
    },
    {
      title: 'Code in writing',
      note: 'Inline code and a code block keep their own fill.',
      width: 560,
      render: () => (
        <Content>
          <h3>Install</h3>
          <Paragraph>
            Add the package, then import <Code>bestax.css</Code> once in your
            app.
          </Paragraph>
          <pre>pnpm add @allxsmith/bestax-bulma</pre>
        </Content>
      ),
    },
  ],
  docs: {
    summary:
      'Styles a run of plain writing: headings, paragraphs, lists, quotes, code and tables.',
    anatomy: [
      [
        'children',
        'The slot that holds the writing, one block under the other.',
      ],
      ['Content/Heading', 'A heading, h1 to h6.'],
      ['Paragraph', 'Body text.'],
      ['ListItem', 'A line of a list, with its bullet or number.'],
      ['Content/Quote', 'A quote on a soft fill with a bar at its start.'],
    ],
    usage: [
      'Use it for articles, help pages, release notes and terms.',
      '`size` scales everything inside: small is 12 pixels, medium 20 and large 24.',
      'Give Content/Heading and Content/Quote the same size as the Content around them.',
      'For a single heading on a page or a card, use Title. Its sizes are not the same as these.',
      'For a table people sort or read row by row, use Table.',
    ],
    dos: [
      'Keep the lines under about 75 characters by setting a width.',
      'Keep headings in order: an h3 goes under an h2.',
    ],
    donts: [
      "Don't put a form, cards or a row of buttons inside it.",
      "Don't pick a heading level for its size.",
    ],
    a11y: [
      'It adds no meaning of its own. Developers write real headings, lists and tables inside it.',
      'Headings have to make sense read one after the other.',
      'Check the contrast when you change the text or background color.',
    ],
  },
});
