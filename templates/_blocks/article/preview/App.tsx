import {
  Box,
  Container,
  Flex,
  Icon,
  IconButton,
  Link,
  Section,
  TableOfContents,
  Tag,
} from '@allxsmith/bestax-bulma';
import {
  Article,
  ArticleTags,
  AuthorBox,
  Kicker,
  PullQuote,
} from './blocks/article';

// The block on its own: a long read from an invented magazine, by an
// invented writer, about an invented harbor.
export default function App() {
  return (
    <Section>
      <Container>
        <Article
          titleId="story"
          kicker={<Kicker>Essays</Kicker>}
          meta={
            <Tag isRounded>
              <Icon name="clock" size="small" />
              <span>Long read</span>
            </Tag>
          }
          title="The harbor that keeps its own time"
          dek="In Sallow Quay the tide table hangs where other towns keep a clock, and nobody has been late for anything in forty years."
          byline={{ name: 'Odile Brandt', line: 'March 4, 2026 · 14 min read' }}
          actions={
            <>
              <IconButton
                icon={<Icon name="link" />}
                aria-label="Copy the link"
              />
              <IconButton
                icon={<Icon name="bookmark" />}
                aria-label="Save for later"
              />
            </>
          }
          cover={
            <Box
              shadow="shadowless"
              radius="radiusless"
              bgColor="primary"
              backgroundColorShade="soft"
              mb="0"
              py="6"
            >
              <Flex justifyContent="center" py="6">
                <Icon
                  name="anchor"
                  size="large"
                  textSize="1"
                  textColor="primary"
                  colorShade="on-scheme"
                />
              </Flex>
            </Box>
          }
          caption="Sallow Quay at low water. A cover is whatever the page gives it, such as a scene."
          rail={
            <TableOfContents
              isSticky
              labels={{ title: 'In this essay' }}
              items={[
                { id: 'the-table', label: 'The tide table' },
                { id: 'the-ferry', label: 'The ferry' },
              ]}
            />
          }
          family="secondary"
          size="medium"
          dropCap
          footer={
            <>
              <ArticleTags tags={['Places', 'The coast', 'Work']} />
              <AuthorBox
                name="Odile Brandt"
                more={<Link href="#story">More from Odile</Link>}
              >
                Odile writes about small ports and the people who work them.
              </AuthorBox>
            </>
          }
        >
          <p>
            The tide table is nailed to the door of the chandlery, under a sheet
            of scratched plastic. It is the only timetable the town keeps. The
            bakery opens an hour before low water, and the school bell follows
            the ferry, which follows the sea.
          </p>
          <h2 id="the-table">The tide table</h2>
          <p>
            Each January the harbor master copies the year out by hand, in two
            inks. Visitors take it for decoration. Everyone else reads it the
            way you would read a watch.
          </p>
          <PullQuote cite="The harbor master, on being asked the time">
            “It’s twenty past the flood. You’ve missed nothing.”
          </PullQuote>
          <h2 id="the-ferry">The ferry</h2>
          <p>
            The ferry has no printed times at all. It leaves when the water lets
            it, and the queue forms by instinct, a little earlier each day and
            then, all at once, a great deal later.
          </p>
        </Article>
      </Container>
    </Section>
  );
}
