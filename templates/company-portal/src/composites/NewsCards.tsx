import { Link } from 'react-router';
import { Title } from '@allxsmith/bestax-bulma';
import type { Post } from '../data/news';
import { personOf } from '../data/people';
import { Art } from './Art';

/** `For everyone`, or `For Works and Dispatch`. */
export const forWords = ({ teams }: Pick<Post, 'teams'>) =>
  teams.length === 0
    ? 'For everyone'
    : `For ${new Intl.ListFormat('en-US').format(teams)}`;

const Headline = ({
  post,
  className,
  as = 'h3',
}: {
  post: Post;
  className: string;
  as?: 'h2' | 'h3';
}) => (
  <Title as={as} className={`hd ${className}`} mb="0">
    <Link to={`/news/${post.id}`}>{post.title}</Link>
  </Title>
);

export function Lead({ post, as }: { post: Post; as?: 'h2' | 'h3' }) {
  return (
    <article className="news-lead">
      {post.art && <Art art={post.art} className="is-wide" />}
      <Headline post={post} className="is-lead" as={as} />
      {post.dek && <p className="is-quiet">{post.dek}</p>}
      <p className="is-quiet is-small">
        {personOf(post.who)!.name}, {post.when.toLowerCase()}. {forWords(post)}
      </p>
    </article>
  );
}

export function Side({ post, as }: { post: Post; as?: 'h2' | 'h3' }) {
  return (
    <article className={`news-side${post.art ? '' : ' has-no-art'}`}>
      {post.art && <Art art={post.art} className="is-square" />}
      <div>
        <Headline post={post} className="is-side" as={as} />
        {post.dek && <p className="is-quiet">{post.dek}</p>}
        <p className="is-quiet is-small">{forWords(post)}</p>
      </div>
    </article>
  );
}
