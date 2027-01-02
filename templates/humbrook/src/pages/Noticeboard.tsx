import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { Markdown } from '@allxsmith/bestax-ai';
import {
  Avatar,
  Avatars,
  Box,
  Button,
  File as FileInput,
  Flex,
  Icon,
  IconButton,
  Input,
  Message,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  TextArea,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { EmojiPicker, WritingBox, emojiName } from '../blocks/message-feed';
import {
  useMyTimeZone,
  useTeam,
  useTeamView,
  type TeamMessage,
} from '../blocks/scripted-team';
import { Face } from '../composites/Face';
import { SentPicture } from '../composites/SentPicture';
import { TeamPage } from '../composites/TeamPage';
import { useHumbrook } from '../composites/humbrook';
import { capital, counted, whenSaid } from '../composites/words';
import { BOARD } from '../data/board';
import { hasRoomFor } from '../data/keep';
import { shrink } from '../data/picture';
import { TEAMMATES } from '../data/script';

/** Room left in the browser for what is written after a picture, in characters. */
const SPARE = 200_000;

const NO_PICTURE =
  'That file can’t be read as a picture. Try a photo or a PNG.';
const NO_ROOM =
  'Your browser has no room left to keep that picture, so it wasn’t added.';

/** Writes a post, and says who will see it before it goes up. */
function Writer() {
  const team = useTeam();
  const { drafts, setDraft, picture } = useHumbrook();
  const text = drafts[BOARD] ?? '';
  const [added, setAdded] = useState<string>();
  const [alt, setAlt] = useState('');
  /** Whether a picture is still being made small, and which one is the last. */
  const [isReading, setIsReading] = useState(false);
  const lastRef = useRef<File>(undefined);
  const [problem, setProblem] = useState('');
  const [posts, setPosts] = useState(0);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const altRef = useRef<HTMLInputElement>(null);
  const everyone = [team.me, ...TEAMMATES.map(({ id }) => id)];

  const add = async (file: File | undefined) => {
    if (!file) return;
    setProblem('');
    setIsReading(true);
    lastRef.current = file;
    const made = await shrink(file);
    if (lastRef.current !== file) return;
    setIsReading(false);
    if (!made) return setProblem(NO_PICTURE);
    if (!hasRoomFor(made.length + SPARE)) return setProblem(NO_ROOM);
    setAdded(made);
    setAlt('');
    requestAnimationFrame(() => altRef.current?.focus());
  };

  const put = () => {
    if (!text.trim() && !added) {
      setProblem('Write something, or add a picture.');
      textRef.current?.focus();
      return;
    }
    team.post(BOARD, text, {
      attachments: added
        ? [{ kind: 'picture', picture: added, alt: alt.trim() || 'A picture' }]
        : undefined,
    });
    setDraft(BOARD, '');
    setAdded(undefined);
    setAlt('');
    setProblem('');
    setPosts(count => count + 1);
    textRef.current?.focus();
  };

  return (
    <Box className="board-writer">
      <form
        noValidate
        onSubmit={event => {
          event.preventDefault();
          put();
        }}
      >
        <Flex gap="1.5">
          <Face id={team.me} size={40} />
          <div className="board-write">
            <TextArea
              ref={textRef}
              aria-label="Something for the whole team"
              placeholder="Something for the whole team"
              rows={2}
              value={text}
              onChange={event => setDraft(BOARD, event.target.value)}
            />
            {added && (
              <Flex gap="1.5" mt="3" flexWrap="wrap" alignItems="flex-start">
                <div className="board-added">
                  <SentPicture picture={added} alt="The picture you added" />
                  <IconButton
                    size="small"
                    color="dark"
                    icon={<Icon name="xmark" />}
                    aria-label="Take the picture off"
                    onClick={() => {
                      // One still being made small isn't wanted either.
                      lastRef.current = undefined;
                      setIsReading(false);
                      setAdded(undefined);
                      setAlt('');
                      textRef.current?.focus();
                    }}
                  />
                </div>
                <div className="board-alt">
                  <Input
                    ref={altRef}
                    label="What it shows"
                    message="For anyone who can’t see it. The picture stays in this browser."
                    value={alt}
                    onChange={event => setAlt(event.target.value)}
                  />
                </div>
              </Flex>
            )}
          </div>
        </Flex>
        {problem && (
          <Message color="warning" mt="3" mb="0" role="alert">
            {problem}
          </Message>
        )}
        <Flex
          className="board-send"
          alignItems="center"
          gap="3"
          flexWrap="wrap"
        >
          <FileInput
            accept="image/*"
            buttonLabel="Add a picture"
            iconLeft={<Icon name="image" />}
            hasName={false}
            size="small"
            onChange={event => {
              const [file] = event.target.files ?? [];
              // The same file can be picked again after it's taken off.
              event.target.value = '';
              void add(file);
            }}
          />
          <Flex className="board-seen" alignItems="center" gap="2">
            <span className="board-faces" aria-hidden="true">
              <Avatars size={24} spacing="sm">
                {everyone.map(id => (
                  <Avatar key={id} size={24} icon={picture(id)} />
                ))}
              </Avatars>
            </span>
            <Span className="is-quiet" textSize="7">
              <Strong>
                All {everyone.length} of {team.script.name.split(' ')[0]}
              </Strong>{' '}
              will see it, no guests
            </Span>
          </Flex>
          {/* It can't be sent while loading, so a picture goes up with its words. */}
          <Button
            type="submit"
            color="primary"
            size="small"
            isLoading={isReading}
          >
            Put it up
          </Button>
        </Flex>
        <StatusRegion
          items={posts ? [{ id: String(posts) }] : []}
          describe={() => 'It’s on the noticeboard.'}
        />
      </form>
    </Box>
  );
}

function Reactions({ post }: { post: TeamMessage }) {
  const { me, react } = useTeam();
  const { person } = useHumbrook();
  return (
    <Flex gap="1" flexWrap="wrap" alignItems="center">
      {post.reactions
        .filter(({ who }) => who.length)
        .map(({ emoji, who }) => (
          <ToggleButton
            key={emoji}
            size="small"
            isRounded
            pressed={who.includes(me)}
            aria-label={`${emojiName(emoji)}: ${who.map(id => (id === me ? 'you' : person(id)?.first)).join(', ')}`}
            onPressedChange={() => react(post.id, emoji)}
          >
            <span aria-hidden="true">
              {emoji} {who.length}
            </span>
          </ToggleButton>
        ))}
      <EmojiPicker
        trigger={
          <IconButton
            size="small"
            color="ghost"
            icon={<Icon name="face-smile" />}
            aria-label="Add a reaction"
          />
        }
        onPick={emoji => {
          const mine = post.reactions
            .find(one => one.emoji === emoji)
            ?.who.includes(me);
          // Picking one you already chose leaves it chosen.
          if (!mine) react(post.id, emoji);
        }}
      />
    </Flex>
  );
}

/** The picture beside a message, who wrote it, when, and its words. */
function Words({ message, size }: { message: TeamMessage; size: number }) {
  const { getTime } = useTeam();
  const { person } = useHumbrook();
  const timeZone = useMyTimeZone();
  const writer = person(message.who);
  const isPost = !message.thread;
  const when = capital(whenSaid(message.at, getTime(), timeZone));
  const words = message.text && <Markdown content={message.text} />;
  if (isPost)
    return (
      <>
        <Flex gap="1.5" alignItems="center">
          <Face id={message.who} size={size} />
          <div className="board-words">
            <Title as="h2" textSize="6" mb="0">
              {writer?.name}
            </Title>
            <Paragraph className="is-quiet" textSize="7" mb="0">
              {when}
            </Paragraph>
          </div>
        </Flex>
        {words && <div className="board-text">{words}</div>}
      </>
    );
  return (
    <Flex gap="1.5">
      <Face id={message.who} size={size} />
      <div className="board-words">
        <Title as="h3" textSize="6" mb="0">
          {writer?.first}
          <Span className="is-quiet" textSize="7" textWeight="normal" ml="2">
            {when}
          </Span>
        </Title>
        {words}
      </div>
    </Flex>
  );
}

function Post({
  post,
  replies,
  shown,
}: {
  post: TeamMessage;
  replies: TeamMessage[];
  /** The id of the message the address asks for. */
  shown: string | null;
}) {
  const team = useTeam();
  const { people, person, drafts, setDraft } = useHumbrook();
  const draft = `${BOARD}/${post.id}`;
  const [isReplying, setIsReplying] = useState(Boolean(drafts[draft]));
  const postRef = useRef<HTMLElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  // What was there before the page opened isn't news.
  const [before] = useState(() => replies.map(({ id }) => id));

  // The box and the button that opens it take turns, and so does the focus. It
  // moves before the next key, so nothing typed straight after is lost.
  const wasReplyingRef = useRef(isReplying);
  useLayoutEffect(() => {
    if (wasReplyingRef.current === isReplying) return;
    wasReplyingRef.current = isReplying;
    const box = postRef.current?.querySelector('textarea');
    (isReplying ? box : openRef.current)?.focus();
  }, [isReplying]);
  const who = post.who === team.me ? undefined : person(post.who)?.first;
  const marks = (id: string) => ({
    'data-post': id,
    tabIndex: -1,
    className: `board-message${shown === id ? ' is-shown' : ''}`,
  });

  return (
    <article ref={postRef}>
      <Box className="board-post">
        <div {...marks(post.id)}>
          <Words message={post} size={40} />
        </div>
        {post.attachments?.map(
          (item, index) =>
            item.kind === 'picture' && (
              <div key={index} className="board-picture">
                <SentPicture {...item} />
              </div>
            )
        )}
        <Reactions post={post} />
        {replies.length > 0 && (
          <div className="board-replies">
            {replies.map(reply => (
              <div key={reply.id} {...marks(reply.id)}>
                <Words message={reply} size={28} />
              </div>
            ))}
          </div>
        )}
        <StatusRegion
          items={replies.filter(
            ({ id, who }) => who !== team.me && !before.includes(id)
          )}
          describe={({ who: id }) =>
            `${person(id)?.first} replied to ${post.who === team.me ? 'your' : `${person(post.who)?.first}’s`} post.`
          }
        />
        {isReplying ? (
          <>
            <WritingBox
              to={who ?? 'the team'}
              people={people.filter(
                ({ id }) =>
                  id !== team.me && TEAMMATES.some(mate => mate.id === id)
              )}
              allowFiles={false}
              value={drafts[draft] ?? ''}
              onChange={text => setDraft(draft, text)}
              onSend={({ text }) =>
                void team.post(BOARD, text, { thread: post.id })
              }
            />
            <Button
              size="small"
              color="ghost"
              mt="2"
              onClick={() => {
                setDraft(draft, '');
                setIsReplying(false);
              }}
            >
              Close
            </Button>
          </>
        ) : (
          <Button
            ref={openRef}
            className="board-reply"
            onClick={() => {
              setIsReplying(true);
            }}
          >
            <Icon name="reply" size="small" />
            <Span>{who ? `Reply to ${who}` : 'Reply'}</Span>
          </Button>
        )}
      </Box>
    </article>
  );
}

/** Pictures and news for the whole team, the newest first. */
export function Noticeboard() {
  const { script } = useTeam();
  const { messages } = useTeamView();
  const { isKept } = useHumbrook();
  const { key } = useLocation();
  const shown = useSearchParams()[0].get('message');
  const all = messages.filter(({ channel }) => channel === BOARD);
  const posts = all.filter(({ thread }) => !thread).reverse();
  const listRef = useRef<HTMLDivElement>(null);

  // A post the address names, again each time it's asked for.
  useEffect(() => {
    if (!shown) return;
    const place = listRef.current?.querySelector<HTMLElement>(
      `[data-post="${CSS.escape(shown)}"]`
    );
    place?.scrollIntoView({ block: 'center' });
    place?.focus({ preventScroll: true });
  }, [shown, key]);

  return (
    <TeamPage
      icon="thumbtack"
      name="Noticeboard"
      about={`Pictures and news for all of ${script.name}`}
    >
      <div className="board" ref={listRef}>
        {!isKept() && (
          <Message color="warning" role="alert">
            Your browser can’t keep what you write here. It’s there until you
            close or reload this page.
          </Message>
        )}
        <Writer />
        <Title as="h2" visibility="sr-only">
          {counted(posts.length)} posts
        </Title>
        {posts.map(post => (
          <Post
            key={post.id}
            post={post}
            replies={all.filter(({ thread }) => thread === post.id)}
            shown={shown}
          />
        ))}
      </div>
    </TeamPage>
  );
}
