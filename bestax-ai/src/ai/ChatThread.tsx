import React, {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  IconButton,
  ScrollArea,
  Stack,
  StatusRegion,
  classNames,
  useBulmaClasses,
  usePrefersReducedMotion,
  usePrefixedClassNames,
  type BulmaClassesProps,
  type validColors,
} from '@allxsmith/bestax-bulma';

/**
 * The words ChatThread draws or announces, each with an English default. A
 * key left out, or set to an empty string, keeps its default.
 */
export interface ChatThreadLabels {
  /**
   * The name of the button that shows while you're scrolled away from the
   * bottom, and takes you back to it.
   * @defaultValue 'Jump to latest'
   */
  jumpToLatest?: string;
  /**
   * Announced once when `isStreaming` turns on.
   * @defaultValue 'Reply started'
   */
  replyStarted?: string;
  /**
   * Announced once when `isStreaming` turns off. It's read as the thread
   * renders without `isStreaming`, so to say how a reply ended, such as that
   * it failed or waits for an approval, pass the words for it in that same
   * render.
   * @defaultValue 'Reply finished'
   */
  replyFinished?: string;
}

/**
 * Props for the ChatThread component. The helper props, the other
 * attributes and the `ref` land on the root `<div>`, apart from the name and
 * `onScroll`, which go to the part that scrolls.
 *
 * @extraProp {React.Ref<HTMLDivElement>} [ref] - Ref forwarded to the root `<div>`.
 * @extraProp {string} [aria-label='Conversation'] - Names the thread, which is a region you can tab to and scroll while its messages overflow it.
 * @extraProp {string} [aria-labelledby] - The id of a visible heading that names the thread, in place of `aria-label`.
 * @extraProp {React.UIEventHandler<HTMLDivElement>} [onScroll] - Called as the thread scrolls.
 * @flexContainer The root is a flex column by the kit's stylesheet, so the
 * flex container helper props apply with no `display` prop.
 */
export interface ChatThreadProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'color'>,
    Omit<BulmaClassesProps, 'color' | 'backgroundColor'> {
  /** Additional CSS classes to apply. */
  className?: string | undefined;
  /**
   * The messages, oldest first, each one child: `ChatEntry`, `Markdown`, or
   * elements of your own. The thread spaces them, and reads each child as a
   * message, so a message that renders as several siblings counts as
   * several.
   */
  children?: React.ReactNode;
  /**
   * Set while a reply is on its way. With `useChat`, that's while `status`
   * is `submitted` or `streaming`, so it's off while a tool call waits for
   * the user's approval, which they can then read. The thread is
   * `aria-busy`, so a screen reader doesn't read the reply as it changes,
   * and it announces once when this turns on and once when it turns off.
   * A question that arrives with its reply while it's on, as
   * `keepQuestionInView` says which, takes the thread to the bottom, as a
   * sent message would, while `autoScroll` is set, and a question that
   * replaces a reply still on its way announces that reply's end and the
   * new start. A reply already on its way as the thread mounts counts only
   * when its message is `aria-busy`, as ChatEntry and Markdown mark one
   * still arriving. A reply that goes on with no new message, as after an
   * approval, carries on from where the reader is: following it down from
   * the bottom, where the approval was, or staying put above it.
   */
  isStreaming?: boolean;
  /**
   * Follows new content down while you're at the bottom, starts at the
   * bottom, and goes back to it when a question arrives with its reply.
   * Scroll up and it stays where you left it, scroll back to the bottom and
   * it follows again. Off, it only moves when you scroll it or use the jump
   * button. Give the thread the conversation's id as its `key`, so opening
   * another conversation starts it afresh, at its bottom.
   */
  autoScroll?: boolean;
  /**
   * While a reply streams, stops following it once the question would
   * scroll out of the top, so you read a long reply from its start. The
   * question is the first message added at the end while a reply is on its
   * way and the reply has none yet, or the first of several added there at
   * once, as `useChat` adds a question with its reply, including one sent
   * while another reply streams. A question that arrives with its reply
   * takes the thread back to the bottom while `autoScroll` is set, and from
   * there it follows until that question would leave the top. Messages
   * loaded above aren't one, and a question rendered before `isStreaming` is
   * set isn't one either: the reply is kept in view in its place, and a
   * reader scrolled away stays where they are. Scroll to the bottom, or use
   * the jump button, and it follows to the end of that reply.
   */
  keepQuestionInView?: boolean;
  /**
   * The thread's height. A number is pixels, and a string is any CSS length
   * (`"30rem"`, `"100%"`). Leave it out in a layout that sizes the thread,
   * such as a flex column, since a thread with no height to scroll in grows
   * with its messages and never follows them.
   */
  height?: number | string | undefined;
  /**
   * The height it grows to with its messages, then scrolls past. A number is
   * pixels.
   */
  maxHeight?: number | string | undefined;
  /** Translations for the words the thread draws and announces. */
  labels?: ChatThreadLabels;
  /** Text color helper. */
  textColor?: (typeof validColors)[number] | 'inherit' | 'current';
  /** Background color helper. */
  bgColor?: (typeof validColors)[number] | 'inherit' | 'current';
}

// `useLayoutEffect` in the browser, so the thread scrolls before it paints,
// and `useEffect` on the server, where React 18 warns about a layout effect.
const useClientLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

// How close to the bottom counts as there, in pixels: scroll positions land
// a fraction of a pixel short, and a nudge shouldn't show the jump button.
const NEAR_BOTTOM = 8;

/** One thing the status region says: a reply starting, or ending. */
interface Announcement {
  id: string;
  text: string;
}

const NO_ANNOUNCEMENTS: Announcement[] = [];

const describe = (announcement: Announcement) => announcement.text;

/** An arrow pointing down, for the jump button. */
const ArrowDown = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M12 4v15" />
    <path d="M6 13l6 6 6-6" />
  </svg>
);

/**
 * The scroll padding at the top, in pixels. A length computes to pixels, and
 * a percentage is of the part that scrolls, as the browser resolves it. A
 * `calc()` that mixes the two isn't read, and counts as none.
 */
const scrollPaddingTop = (scroller: HTMLElement): number => {
  const value = getComputedStyle(scroller).scrollPaddingTop;
  const amount = parseFloat(value) || 0;
  return value.trim().endsWith('%')
    ? (amount * scroller.clientHeight) / 100
    : /^-?[\d.]+(px)?$/.test(value.trim())
      ? amount
      : 0;
};

/**
 * How far down the thread can scroll before the question leaves its top: its
 * place in the content, less the scroll padding, where a link or focus would
 * put it.
 */
const questionTopIn = (scroller: HTMLElement, question: Element): number =>
  question.getBoundingClientRect().top -
  scroller.getBoundingClientRect().top +
  scroller.scrollTop -
  scrollPaddingTop(scroller);

/** How far from the bottom the element that scrolls is. */
const fromBottom = (scroller: HTMLElement): number =>
  scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;

/**
 * The `ChatThread` component renders a conversation's messages as a log that follows a reply as it streams in.
 *
 * It takes any children: `ChatEntry`, `Markdown`, or elements of your own.
 * While you're at the bottom, it follows new content down, and once you
 * scroll up it stays where you left it, with a button to jump back to the
 * latest. While a reply streams, it stops following before the question
 * scrolls out of the top. The messages are a `role="log"` that's
 * `aria-busy` while `isStreaming` is set, and the thread announces once when
 * a reply starts and once when it's done, rather than as each word arrives.
 * The jump button scrolls at once when the user asks for reduced motion.
 *
 * @function
 * @param {ChatThreadProps} props - Props for the ChatThread component.
 * @param {React.Ref<HTMLDivElement>} ref - Forwarded ref to the root `<div>`.
 * @returns {JSX.Element} The rendered thread.
 *
 * @example
 * const busy = status === 'submitted' || status === 'streaming';
 *
 * <ChatThread height="30rem" isStreaming={busy}>
 *   {messages.map(message => (
 *     <Markdown key={message.id} content={textOf(message)} />
 *   ))}
 * </ChatThread>
 */
export const ChatThread = forwardRef<HTMLDivElement, ChatThreadProps>(
  function ChatThread(
    {
      children,
      isStreaming = false,
      autoScroll = true,
      keepQuestionInView = true,
      height,
      maxHeight,
      labels,
      className,
      style,
      textColor,
      bgColor,
      onScroll,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      ...props
    },
    ref
  ) {
    // The partial makes the root a flex column, so the container helpers
    // (alignItems and the rest) apply without a `display` prop.
    const { bulmaHelperClasses, rest } = useBulmaClasses(
      { color: textColor, backgroundColor: bgColor, ...props },
      { flexContainer: true }
    );
    const rootClass = usePrefixedClassNames('chat-thread');
    const scrollClass = usePrefixedClassNames('chat-thread-scroll');
    const logClass = usePrefixedClassNames('chat-thread-log');
    const jumpClass = usePrefixedClassNames('chat-thread-jump');
    const prefersReducedMotion = usePrefersReducedMotion();

    const jumpLabel = labels?.jumpToLatest || 'Jump to latest';
    const startedText = labels?.replyStarted || 'Reply started';
    const finishedText = labels?.replyFinished || 'Reply finished';

    const scrollerRef = useRef<HTMLDivElement>(null);
    const logRef = useRef<HTMLDivElement>(null);
    const jumpRef = useRef<HTMLButtonElement>(null);
    // What the scroll handlers read, which they're not re-created for.
    const latestRef = useRef({
      isStreaming,
      autoScroll,
      keepQuestionInView,
      prefersReducedMotion,
    });
    // Where scrolling stands, which changes outside renders.
    const scrollRef = useRef({
      // Following new content down, as at the bottom.
      following: true,
      // A question the reader scrolled past to the bottom, or jumped past, so
      // its reply is followed to the end.
      pastQuestion: null as Element | null,
      // Where the thread last scrolled itself to, until the scroll lands.
      target: null as number | null,
      // The position after the last scroll, to tell which way the next went.
      lastTop: 0,
      // The question of the reply in flight, while there is one.
      question: null as Element | null,
      // The messages as of the last render, to tell which are new.
      seen: new Set<Element>(),
      // A reply was already on its way when the thread mounted, so its
      // question, which it doesn't know, may be answered by another.
      unanchored: false,
      mounted: false,
    });
    const [away, setAway] = useState(false);
    // How many replies have started, which names each one's announcements.
    // It moves in the same render as `isStreaming`, and when a question
    // replaces a reply still on its way.
    const [replies, setReplies] = useState({
      streaming: isStreaming,
      count: isStreaming ? 1 : 0,
    });
    let { count } = replies;
    if (replies.streaming !== isStreaming) {
      if (isStreaming) count += 1;
      setReplies({ streaming: isStreaming, count });
    }

    useClientLayoutEffect(() => {
      latestRef.current = {
        isStreaming,
        autoScroll,
        keepQuestionInView,
        prefersReducedMotion,
      };
    });

    /**
     * Shows the jump button while the thread is away from the bottom. When
     * it goes with focus on it, focus goes to the thread rather than to the
     * page. The thread is a region you can tab to while it overflows, and one
     * that has stopped takes focus all the same, and stays a tab stop until
     * focus leaves it, as ScrollArea keeps a focused region.
     */
    const updateAway = useCallback(() => {
      const scroller = scrollerRef.current!;
      const isAway = fromBottom(scroller) > NEAR_BOTTOM;
      const jump = jumpRef.current;
      if (
        !isAway &&
        jump &&
        (jump.getRootNode() as Document | ShadowRoot).activeElement === jump
      ) {
        if (!scroller.hasAttribute('tabindex')) {
          scroller.setAttribute('tabindex', '-1');
        }
        scroller.focus({ preventScroll: true });
      }
      setAway(isAway);
    }, []);

    /**
     * Scrolls the thread itself, noting where to, so the scroll is known as
     * its own. Only the jump button's scroll is smooth: following is instant.
     */
    const scrollTo = useCallback((top: number, smooth = false) => {
      const scroller = scrollerRef.current!;
      if (Math.abs(scroller.scrollTop - top) < 1) return;
      const state = scrollRef.current;
      state.target = top;
      // An instant scroll is there at once, though its event comes later,
      // and a reader's scroll in between can arrive as the same event, so
      // it's measured from here. A smooth one moves down from where it is.
      if (!smooth) state.lastTop = top;
      scroller.scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
    }, []);

    /**
     * Follows the content down while the thread is following, as far as the
     * question allows while a reply streams.
     */
    const follow = useCallback(() => {
      const scroller = scrollerRef.current;
      /* istanbul ignore next: it only runs while mounted */
      if (!scroller) return;
      const state = scrollRef.current;
      const { autoScroll: follows, isStreaming: streaming } = latestRef.current;
      if (follows && state.following) {
        const bottom = scroller.scrollHeight - scroller.clientHeight;
        let top = bottom;
        if (latestRef.current.keepQuestionInView && streaming) {
          const { question } = state;
          // A question that has left the page, such as one remounted under
          // a new key, holds nothing.
          if (question?.isConnected && question !== state.pastQuestion) {
            const questionTop = questionTopIn(scroller, question);
            if (questionTop < bottom) {
              // Never upward: a question taller than the thread is read
              // from wherever the reader already is.
              top = Math.max(questionTop, scroller.scrollTop);
              state.following = false;
            }
          }
        }
        scrollTo(top);
      }
      updateAway();
    }, [scrollTo, updateAway]);

    // Finds the question of the reply in flight among the messages each
    // render adds: the first new one while the reply has no question yet, or
    // the first of several that arrive at once, a question and its reply, as
    // `useChat` adds them, even while another reply streams. A question that
    // arrives with its reply takes the thread to the bottom, as a sent
    // message would. One that arrives alone only anchors the reply, since it
    // may be the reply to a question shown before `isStreaming` was set, and
    // the reader stays where they are. Messages there on mount aren't new,
    // so a thread that mounts mid-reply follows it to the bottom, and one
    // added while no reply is on its way is no question. It runs after every
    // render, since only the rendered messages say what came in.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- each render's messages are what it reads
    useClientLayoutEffect(() => {
      const state = scrollRef.current;
      const children = Array.from(logRef.current!.children);
      // Only what comes after the last message already there: a question and
      // its reply are appended, and history loaded above, or an earlier
      // branch swapped in, is no question.
      let kept = -1;
      children.forEach((child, index) => {
        if (state.seen.has(child)) kept = index;
      });
      const added = state.mounted ? children.slice(kept + 1) : [];
      // A reply on its way as the thread mounts shows as a message that's
      // busy, as ChatEntry and Markdown mark one. With none, the reply hasn't
      // shown yet, as while a file uploads, and the question still to come is
      // its own.
      if (!state.mounted) {
        state.unanchored =
          isStreaming &&
          children.some(child => child.getAttribute('aria-busy') === 'true');
      }
      state.seen = new Set(children);
      state.mounted = true;
      if (!isStreaming) {
        state.question = null;
        state.unanchored = false;
      } else if (added.length > 0 && (!state.question || added.length > 1)) {
        const withReply = added.length > 1;
        // A question that replaces a reply still on its way, with no idle
        // render between, ends that reply and starts another, for the
        // status region too: one with a question, or one that was on its way
        // when the thread mounted. A question that shows after its reply
        // began, as after an upload, is that reply's own.
        if (withReply && (state.question || state.unanchored)) {
          setReplies(current => ({ ...current, count: current.count + 1 }));
        }
        state.question = added[0];
        state.unanchored = false;
        if (withReply) state.following = true;
        follow();
      }
    });

    // Starts at the bottom, and follows the messages and the thread as they
    // change size. Turning `autoScroll` on goes to the bottom, past the
    // question of a reply in flight, as the jump button does.
    useClientLayoutEffect(() => {
      const state = scrollRef.current;
      state.following = true;
      state.pastQuestion = state.question;
      follow();
      if (typeof ResizeObserver === 'undefined') return undefined;
      const resizes = new ResizeObserver(() => follow());
      resizes.observe(scrollerRef.current!);
      resizes.observe(logRef.current!);
      return () => resizes.disconnect();
    }, [follow, autoScroll]);

    const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
      onScroll?.(event);
      // `onScroll` may have taken the thread off the page.
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const state = scrollRef.current;
      const top = scroller.scrollTop;
      if (state.target !== null && Math.abs(top - state.target) < 1) {
        // The thread's own scroll has landed.
        state.target = null;
      } else if (top < state.lastTop - 0.5 && fromBottom(scroller) > 1) {
        // The reader scrolled up, by any amount, which stops the follow and
        // any jump. Content that shrinks under a reader at the bottom moves
        // them up too, to the new bottom, which isn't one.
        state.following = false;
        state.target = null;
      } else if (fromBottom(scroller) <= NEAR_BOTTOM) {
        // The reader is at the bottom, so it follows again, to the end of
        // the reply when they're past its question.
        state.following = true;
        const { question } = state;
        if (question?.isConnected && questionTopIn(scroller, question) < top) {
          state.pastQuestion = question;
        }
      }
      state.lastTop = top;
      updateAway();
    };

    const jumpToLatest = () => {
      const scroller = scrollerRef.current!;
      const state = scrollRef.current;
      state.following = true;
      state.pastQuestion = state.question;
      scrollTo(
        scroller.scrollHeight - scroller.clientHeight,
        !latestRef.current.prefersReducedMotion
      );
    };

    // What the status region says, with ids of each reply's own: that it
    // started while `isStreaming` is on, and that it finished once it's off.
    // The region announces an item once, a little after it appears, and
    // drops one that goes before then, so a start that ends that soon is
    // dropped for the end. The last reply's end stays while the next one
    // streams, so a reply that starts that soon after one ends doesn't drop
    // that end.
    const announcements = useMemo(() => {
      const ended = isStreaming ? count - 1 : count;
      return [
        ...(ended > 0
          ? [{ id: `finished:${ended}`, text: finishedText }]
          : NO_ANNOUNCEMENTS),
        ...(isStreaming
          ? [{ id: `started:${count}`, text: startedText }]
          : NO_ANNOUNCEMENTS),
      ];
    }, [isStreaming, count, startedText, finishedText]);

    return (
      <div
        ref={ref}
        className={classNames(rootClass, bulmaHelperClasses, className)}
        style={
          height !== undefined || maxHeight !== undefined
            ? {
                ...style,
                ...(height !== undefined && { height }),
                ...(maxHeight !== undefined && { maxHeight }),
              }
            : style
        }
        {...rest}
      >
        <ScrollArea
          ref={scrollerRef}
          className={scrollClass}
          orientation="vertical"
          aria-label={ariaLabelledby ? undefined : ariaLabel || 'Conversation'}
          aria-labelledby={ariaLabelledby}
          onScroll={handleScroll}
        >
          {/* `additions`: new messages and blocks are read, not each change
              to the text of one already there. */}
          <Stack
            ref={logRef}
            className={logClass}
            role="log"
            aria-busy={isStreaming}
            aria-relevant="additions"
          >
            {children}
          </Stack>
        </ScrollArea>
        {away && (
          <IconButton
            ref={jumpRef}
            className={jumpClass}
            aria-label={jumpLabel}
            isRounded
            onClick={jumpToLatest}
          >
            <ArrowDown />
          </IconButton>
        )}
        <StatusRegion items={announcements} describe={describe} />
      </div>
    );
  }
);

ChatThread.displayName = 'ChatThread';

export default ChatThread;
