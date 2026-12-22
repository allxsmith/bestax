import { useState } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Container, Section, Title } from '@allxsmith/bestax-bulma';
import { PostList, TintCover, type Post } from './blocks/post-list';

// The block on its own: a village paper's news, invented, with tinted
// covers where a template would put its scenes. `?layout=rows` shows the
// rows, and `?style=tag` draws each category as a Tag in its color.
// `?covers=none` leaves the covers out.
const query = new URLSearchParams(window.location.search);
const rows = query.get('layout') === 'rows';
const tags = query.get('style') === 'tag';
const bare = query.get('covers') === 'none';

const POSTS: Post[] = [
  {
    to: '/news/footbridge',
    category: { label: 'Town', color: 'primary' },
    title: 'The footbridge reopens on Saturday',
    dek: 'Two winters after the flood took it, the bridge at Millrace is back, a hand’s width higher than before.',
    byline: 'Hollis Wren',
    meta: 'March 4 · 4 min read',
    cover: <TintCover color="primary" icon="bridge-water" />,
  },
  {
    to: '/news/seed-swap',
    category: { label: 'Gardens', color: 'success' },
    title: 'Seed swap fills the hall, again',
    dek: 'Bring what you saved, take what you need, and nobody counts.',
    byline: 'Petra Lund',
    meta: 'March 2 · 3 min read',
    cover: <TintCover color="success" icon="seedling" />,
  },
  {
    to: '/news/night-bus',
    category: { label: 'Transport', color: 'warning' },
    title: 'A night bus, on trial until June',
    dek: 'The last bus now leaves the square at half past eleven on Fridays.',
    byline: 'Hollis Wren',
    meta: 'February 27 · 2 min read',
    // A row's cover is a thumbnail, too small for a line of the story.
    cover: rows ? (
      <TintCover color="warning" />
    ) : (
      <TintCover
        color="warning"
        quote="“We counted eleven riders the first night, and one dog.”"
      />
    ),
  },
  {
    to: '/news/library-hours',
    category: { label: 'Town', color: 'primary' },
    title: 'The library keeps its Sunday hours',
    dek: 'Volunteers will staff the desk from ten until two.',
    byline: 'By the library friends',
    meta: 'February 20',
    cover: <TintCover color="info" icon="book-open" />,
  },
];

function Page() {
  const [page, setPage] = useState(1);
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="3">
          Latest news
        </Title>
        <PostList
          posts={
            bare ? POSTS.map(post => ({ ...post, cover: undefined })) : POSTS
          }
          layout={rows ? 'rows' : 'cards'}
          featured={!rows}
          headingLevel="h2"
          categoryStyle={tags ? 'tag' : 'kicker'}
          pagination={{
            total: 6,
            current: page,
            onPageChange: setPage,
            previousLabel: 'Newer',
            nextLabel: 'Older',
          }}
        />
      </Container>
    </Section>
  );
}

const router = createMemoryRouter([{ path: '*', Component: Page }]);

export default function App() {
  return <RouterProvider router={router} />;
}
