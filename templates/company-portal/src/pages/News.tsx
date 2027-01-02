import { Link } from 'react-router';
import { Button, Icon, Span } from '@allxsmith/bestax-bulma';
import { Lead, Side } from '../composites/NewsCards';
import { PageTitle } from '../composites/Parts';
import { useStore } from '../data/store';

export function News() {
  const { posts, draft } = useStore();
  const [lead, ...others] = posts;
  return (
    <>
      <PageTitle
        title="News"
        aside={
          <Button as={Link} to="/news/post" color="primary">
            <Icon name="bullhorn" />
            <Span>{draft ? 'Finish your post' : 'Post news'}</Span>
          </Button>
        }
      >
        What’s going on, from whoever knows.
      </PageTitle>
      <div className="news-front is-page">
        {lead && <Lead post={lead} as="h2" />}
        <div className="pile is-loose">
          {others.map(post => (
            <Side key={post.id} post={post} as="h2" />
          ))}
        </div>
      </div>
    </>
  );
}
