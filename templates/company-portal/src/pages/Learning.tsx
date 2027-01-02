import { Link } from 'react-router';
import {
  Button,
  Icon,
  RingProgress,
  Span,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { TileWall } from '../composites/Art';
import { sayIt, useSay } from '../composites/hooks';
import { Card, PageTitle } from '../composites/Parts';
import { personOf } from '../data/people';
import { joinCourse, leaveCourse, useStore } from '../data/store';
import { COURSES } from '../data/work';

const HAVE_TO = [
  {
    id: 'kiln-safety',
    title: 'Kiln safety, 2027',
    about: 'Due today. About four minutes left',
    done: 60,
    button: 'Carry on',
  },
  {
    id: 'customer-details',
    title: 'Keeping customer details safe',
    about: 'Due June 30. 15 minutes',
    done: 0,
    button: 'Start',
  },
];
const LEFT = [
  'Nothing you have to do, and plenty you don’t.',
  'One thing you have to do, and plenty you don’t.',
  'Two things you have to do, and plenty you don’t.',
];

export function Learning() {
  const { read, courses } = useStore();
  const [said, say] = useSay();
  const left = HAVE_TO.filter(({ id }) => !read.includes(id)).length;
  return (
    <>
      <PageTitle title="Learning">{LEFT[left]}</PageTitle>
      <StatusRegion items={said} describe={sayIt} />
      <div className="two is-wide">
        {HAVE_TO.map(({ id, title, about, done, button }) => {
          const isRead = read.includes(id);
          const value = isRead ? 100 : done;
          return (
            <Card key={id} className="must">
              <RingProgress value={value} color="primary" label={title}>
                {value}%
              </RingProgress>
              <div>
                <Title as="h2" className="hd is-card" mb="0">
                  {title}
                </Title>
                <p className="is-quiet">
                  {isRead ? 'Done, and thank you' : about}
                </p>
              </div>
              <Button
                as={Link}
                to={`/handbook?page=${id}`}
                color={done && !isRead ? 'primary' : undefined}
                aria-label={`${isRead ? 'Read it again' : button}: ${title}`}
              >
                {isRead ? 'Read it again' : button}
              </Button>
            </Card>
          );
        })}
      </div>
      <Title as="h2" className="hd is-part">
        Because you wanted to
      </Title>
      <ul className="four">
        {COURSES.map(({ id, title, who, when, color, isLive }) => {
          const isIn = courses.includes(id);
          const button = isLive
            ? isIn
              ? 'You have a place'
              : 'Save me a place'
            : isIn
              ? 'Saved for later'
              : 'Save it for later';
          return (
            <li key={id} className="tile-card">
              <TileWall glaze={color} />
              <div>
                <Title as="h3" className="hd is-side" mb="0">
                  {title}
                </Title>
                <p className="tile-who">
                  <Link to={`/people?person=${who}`}>
                    {personOf(who)!.name}
                  </Link>
                </p>
                <p className="is-quiet is-small">{when}</p>
                <Button
                  aria-label={`${button}: ${title}`}
                  onClick={() => {
                    if (isIn) leaveCourse(id);
                    else joinCourse(id);
                    say(
                      isIn
                        ? `You gave up ${title}`
                        : isLive
                          ? `You have a place at ${title}`
                          : `${title} is saved for later`
                    );
                  }}
                >
                  {isIn && <Icon name="check" />}
                  <Span>{button}</Span>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
