import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import {
  Button,
  Icon,
  Input,
  Paragraph,
  Span,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { Art } from '../composites/Art';
import { Face } from '../composites/Face';
import { sayIt, useSay, useTitle } from '../composites/hooks';
import { Marked } from '../composites/Marked';
import { Side, forWords } from '../composites/NewsCards';
import { Card, Heading } from '../composites/Parts';
import type { Post } from '../data/news';
import { ME, personOf } from '../data/people';
import { addReply, sayRead, useStore } from '../data/store';
import { NotFound } from './NotFound';

export function Article() {
  const { id } = useParams();
  const { posts } = useStore();
  const post = posts.find(each => each.id === id);
  return post ? (
    <ArticlePage key={post.id} post={post} others={posts} />
  ) : (
    <NotFound />
  );
}

function ArticlePage({ post, others }: { post: Post; others: Post[] }) {
  useTitle(post.title);
  const { read } = useStore();
  const who = personOf(post.who)!;
  const isRead = read.includes(post.id);
  const readRef = useRef<HTMLParagraphElement>(null);
  const wasReadRef = useRef(isRead);
  useEffect(() => {
    if (isRead && !wasReadRef.current) focusIfLost(readRef.current);
  }, [isRead]);
  return (
    <div className="with-side is-article">
      <article>
        <Title as="h1" className="hd is-page" mb="0">
          {post.title}
        </Title>
        {post.dek && (
          <Paragraph className="lead is-quiet">{post.dek}</Paragraph>
        )}
        <div className="who">
          <Face person={who} />
          <div>
            <Link to={`/people?person=${who.id}&in=anyone`}>{who.name}</Link>
            <p className="is-quiet is-small">
              {post.when}. {forWords(post)}
            </p>
          </div>
        </div>
        {post.art && <Art art={post.art} className="is-wide" isDescribed />}
        <Marked text={post.body} />
        {post.asksRead &&
          (who.id === ME ? (
            <p className="note is-plain">
              <b>Nobody has read it yet.</b> It only just went out.
            </p>
          ) : isRead ? (
            <p ref={readRef} tabIndex={-1} className="note is-good">
              <b>You’ve read it.</b> Thank you.
            </p>
          ) : (
            <Button color="primary" onClick={() => sayRead(post.id)}>
              <Icon name="check" />
              <Span>I’ve read it</Span>
            </Button>
          ))}
        {post.replies && <Replies post={post} />}
      </article>
      <Card>
        <Heading more={{ to: '/news', text: 'All news' }}>More news</Heading>
        <div className="pile is-loose">
          {others
            .filter(each => each !== post)
            .slice(0, 3)
            .map(each => (
              <Side key={each.id} post={each} />
            ))}
        </div>
      </Card>
    </div>
  );
}

function Replies({ post }: { post: Post }) {
  const replies = post.replies ?? [];
  const [text, setText] = useState('');
  const [said, say] = useSay();
  const boxRef = useRef<HTMLInputElement>(null);
  const send = (event: FormEvent) => {
    event.preventDefault();
    boxRef.current?.focus();
    if (!text.trim()) return;
    addReply(post.id, text.trim());
    setText('');
    say('Your reply is up');
  };
  return (
    <section className="replies" aria-labelledby="replies">
      <Title as="h2" id="replies" className="hd is-card" mb="0">
        {replies.length === 0
          ? 'No replies yet'
          : replies.length === 1
            ? '1 reply'
            : `${replies.length} replies`}
      </Title>
      <StatusRegion items={said} describe={sayIt} />
      <ul className="pile">
        {replies.map(reply => {
          const who = personOf(reply.who)!;
          return (
            <li key={reply.id} className="who">
              <Face person={who} />
              <div>
                <b>{who.id === ME ? 'You' : who.name}</b>
                <p>{reply.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <form onSubmit={send} className="inline-form">
        <Input
          ref={boxRef}
          aria-label="Your reply"
          placeholder="Say something"
          value={text}
          onChange={event => setText(event.target.value)}
        />
        <Button type="submit">Reply</Button>
      </form>
    </section>
  );
}
