import { useEffect } from 'react';
import {
  Link,
  useLocation,
  useNavigationType,
  useSearchParams,
} from 'react-router';
import { Input } from '@allxsmith/bestax-bulma';
import { Face } from '../composites/Face';
import { Card, Heading, PageTitle } from '../composites/Parts';
import { searchHandbook } from '../data/handbook';
import { ROOMS, floorWith } from '../data/floors';
import { PEOPLE } from '../data/people';
import { useStore } from '../data/store';
import { roomNow, whereWords } from '../data/where';
import { squash } from '../data/words';

const TRY = ['glaze', 'desk B1', 'expenses', 'Oxblood'];

/** One box for people, rooms, the handbook and the news. */
export function Search() {
  const state = useStore();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  // The slash key comes here to type.
  const { state: asked } = useLocation();
  const how = useNavigationType();
  const isTyping = asked === 'typing' && how !== 'POP';
  useEffect(() => {
    if (isTyping) document.getElementById('search-box')?.focus();
  }, [isTyping]);
  const words = squash(query).split(/\s+/).filter(Boolean);
  const has = (...texts: string[]) => {
    const text = squash(texts.join(' '));
    return words.length > 0 && words.every(word => text.includes(word));
  };
  const people = PEOPLE.filter(person =>
    has(
      person.name,
      person.job,
      person.team,
      person.askAbout,
      whereWords(person, state).words
    )
  );
  const rooms = ROOMS.filter(room => has(room.name, room.about));
  const pages = searchHandbook(query);
  const news = state.posts.filter(post => has(post.title, post.dek, post.body));
  const count = people.length + rooms.length + pages.length + news.length;
  return (
    <>
      <PageTitle title="Search" />
      <div role="search" className="search-box">
        <Input
          id="search-box"
          type="search"
          size="medium"
          aria-label="Search people, rooms, the handbook and the news"
          placeholder="People, rooms, the handbook, the news"
          iconLeftName="magnifying-glass"
          value={query}
          onChange={event =>
            setParams(event.target.value ? { q: event.target.value } : {}, {
              replace: true,
              preventScrollReset: true,
            })
          }
        />
      </div>
      <p className="is-quiet search-count" aria-live="polite">
        {words.length === 0 ? (
          <>
            Try{' '}
            {TRY.map((text, index) => (
              <span key={text}>
                {index > 0 && (index === TRY.length - 1 ? ' or ' : ', ')}
                <Link
                  to={`/search?q=${encodeURIComponent(text)}`}
                  className="more"
                >
                  {text}
                </Link>
              </span>
            ))}
          </>
        ) : count === 0 ? (
          'Nothing for that. Try a shorter word.'
        ) : count === 1 ? (
          '1 thing'
        ) : (
          `${count} things`
        )}
      </p>
      <div className="two is-wide is-start">
        {people.length > 0 && (
          <Card>
            <Heading>People</Heading>
            <ul className="pile is-tight">
              {people.map(person => (
                <li key={person.id} className="who">
                  <Face person={person} />
                  <div>
                    <Link to={`/people?person=${person.id}`}>
                      {person.name}
                    </Link>
                    <p className="is-quiet is-small">
                      {person.job}. {whereWords(person, state).words}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {rooms.length > 0 && (
          <Card>
            <Heading>Rooms</Heading>
            <ul className="pile is-tight">
              {rooms.map(room => (
                <li key={room.id} className="who">
                  <span
                    className="swatch"
                    style={{ backgroundColor: room.color }}
                  />
                  <div>
                    <Link to={`/spaces?pick=${room.id}`}>{room.name}</Link>
                    <p className="is-quiet is-small">
                      {[
                        `${floorWith(room.id).name} floor`,
                        roomNow(room, state.bookings).long,
                      ]
                        .filter(Boolean)
                        .join('. ')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {pages.length > 0 && (
          <Card>
            <Heading>Handbook</Heading>
            <ul className="pile is-tight">
              {pages.map(page => (
                <li key={page.id}>
                  <Link
                    to={`/handbook?page=${page.id}`}
                    className="result-link"
                  >
                    {page.title}
                  </Link>
                  <p className="is-quiet is-small">{page.answer[0]}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {news.length > 0 && (
          <Card>
            <Heading>News</Heading>
            <ul className="pile is-tight">
              {news.map(post => (
                <li key={post.id}>
                  <Link to={`/news/${post.id}`} className="result-link">
                    {post.title}
                  </Link>
                  <p className="is-quiet is-small">{post.when}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
