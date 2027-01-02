import {
  Avatar,
  Button,
  Buttons,
  Content,
  Delete,
  Input,
  Media,
  Tag,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const Img = ({ s = 64 }: { s?: number }) => (
  <div
    data-kit-name="image"
    style={{
      width: s,
      height: s,
      borderRadius: 6,
      background: 'var(--bulma-background-active)',
    }}
  />
);
const level: Record<string, string> = {
  0: 'first',
  16: 'following',
  12: 'nested',
  8: 'nested-deep',
};
const body = (v: V) => {
  const m = (
    <Media>
      <Media.Left as="div">
        <Img s={v.position.startsWith('nested') ? 48 : 64} />
      </Media.Left>
      <Media.Content>
        <Content>
          <p>
            <strong>Name</strong> <small>2 hours ago</small>
            <br />
            Text beside the picture. It wraps in the room that is left, and the
            whole row grows with it.
          </p>
        </Content>
      </Media.Content>
      <Media.Right>
        <Delete ariaLabel="Delete" />
      </Media.Right>
    </Media>
  );
  const inside = (n: any) => (
    <div className="media" style={{ display: 'block', padding: 0, border: 0 }}>
      {n}
    </div>
  );
  return v.position === 'following' ? (
    <div>
      <div className="media" style={{ display: 'none' }} />
      {m}
    </div>
  ) : v.position === 'nested' ? (
    inside(m)
  ) : v.position === 'nested-deep' ? (
    inside(inside(m))
  ) : (
    <div>{m}</div>
  );
};
const post = (name: string, when: string, text: string) => (
  <>
    <Media.Left as="div">
      <Avatar name={name} />
    </Media.Left>
    <Media.Content>
      <Content>
        <p>
          <strong>{name}</strong> <small>{when}</small>
          <br />
          {text}
        </p>
      </Content>
    </Media.Content>
  </>
);
export default kit({
  name: 'Media',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Media',
      code: (_v, p) => (
        <Media>
          {p.on('hasLeft') && <Media.Left>{p.slot('left')}</Media.Left>}
          <Media.Content>{p.slot('content')}</Media.Content>
          {p.on('hasRight') && <Media.Right>{p.slot('right')}</Media.Right>}
        </Media>
      ),
      of: Media,
      axes: { position: ['first', 'following', 'nested', 'nested-deep'] },
      cols: 'position',
      width: 480,
      root: h => [...h.querySelectorAll('.media')].at(-1) as HTMLElement,
      description:
        'A picture with text beside it: a comment, a message, a search result. Fill the three slots.',
      render: body,
      slots: {
        left: '.media-left',
        content: '.media-content',
        right: '.media-right',
      },
      show: { hasLeft: '.media-left', hasRight: '.media-right' },
      when: (p, el) =>
        !p.bgColor &&
        !/(^| )p[trblxy]?-/.test(el.className) &&
        !!el.querySelector(':scope > .media-content') &&
        Math.round(parseFloat(getComputedStyle(el).paddingTop)) in level,
      toVariant: (_, el) => ({
        position:
          level[Math.round(parseFloat(getComputedStyle(el).paddingTop))],
      }),
    },
  ],
  examples: [
    {
      title: 'Comments',
      width: 700,
      note: 'The second comment is `following`, which adds the line above it.',
      render: () => (
        <div>
          <Media>
            {post(
              'Mara Lind',
              'an hour ago',
              'The new empty state reads much better. Could we use the same wording on the billing page?'
            )}
            <Media.Right>
              <Tag color="success">Resolved</Tag>
            </Media.Right>
          </Media>
          <Media>
            {post(
              'Theo Park',
              '20 minutes ago',
              'Yes. I have added it to the list for Thursday.'
            )}
          </Media>
        </div>
      ),
    },
    {
      title: 'Write a reply',
      width: 700,
      render: () => (
        <Media>
          <Media.Left as="div">
            <Avatar name="Ines Moreau" />
          </Media.Left>
          <Media.Content>
            <Input aria-label="Reply" placeholder="Add a comment" />
            <Buttons style={{ marginTop: 12 }}>
              <Button color="primary">Comment</Button>
              <Button>Cancel</Button>
            </Buttons>
          </Media.Content>
        </Media>
      ),
    },
  ],
  docs: {
    summary:
      'A picture or icon on one side, text beside it, and room for an action on the other side.',
    anatomy: [
      [
        'left',
        'Optional slot for an avatar, a picture or an icon. Turn it off with `hasLeft`.',
      ],
      [
        'content',
        'The slot for the text and anything under it. It takes the room that is left.',
      ],
      [
        'right',
        'Optional slot for a delete button, a tag or a menu. Turn it off with `hasRight`.',
      ],
    ],
    usage: [
      'Stack media on top of each other for a list. Use `position=following` for every one after the first: it has the line and the space above it. In code that comes by itself.',
      'For replies, put a media in the content slot with `position=nested`, and replies to those with `nested-deep`.',
      'Leave 16 pixels between two media in a list.',
    ],
    dos: [
      'Keep pictures in one list the same size.',
      'Put the name first and in bold.',
    ],
    donts: [
      "Don't nest more than two levels deep.",
      "Don't put more than one action on the right. Put the rest under the text.",
    ],
    states: ['A media has no states of its own.'],
    a11y: [
      'In code each one is an article, or a div with `as`.',
      'Give icon buttons in it a name, such as Reply or Delete.',
    ],
    props: ['as', 'color'],
  },
});
