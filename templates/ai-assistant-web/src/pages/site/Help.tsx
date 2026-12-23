import { useEffect, useRef, useState } from 'react';
import {
  Link,
  useHref,
  useLinkClickHandler,
  useNavigate,
  useSearchParams,
} from 'react-router';
import {
  Autocomplete,
  Badge,
  Block,
  Box,
  Breadcrumb,
  Button,
  Card,
  Cell,
  Column,
  Columns,
  Content,
  FloatButton,
  FloatButtons,
  Grid,
  Icon,
  IconText,
  LinkButton,
  Media,
  OrderedList,
  ListItem,
  Panel,
  Paragraph,
  Rate,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile } from '../../blocks/marketing-kit';
import { PageHead } from '../../composites/site/PageHead.tsx';
import {
  HELP_ARTICLES,
  HELP_TOPICS,
  SUPPORT,
  type HelpArticle,
} from '../../site/content.ts';

/** Where each list and article is, so Back and a shared link open it. */
const HOME = '/help#answers';
const topicAt = (id: string) => `/help?topic=${id}#answers`;
const articleAt = (id: string) => `/help?article=${id}#answers`;

const THANKS = [
  'Sorry about that. We’ll rewrite it.',
  'Thanks. We’ll make it clearer.',
  'Thanks for saying so.',
  'Glad it helped.',
  'Glad it helped.',
];

/** One article, with where it sits and a way to say whether it helped. */
function Article({ article }: { article: HelpArticle }) {
  const [stars, setStars] = useState(0);
  const topic = HELP_TOPICS.find(each => each.id === article.topic);
  return (
    <Box>
      <Breadcrumb aria-label="Where this article sits">
        <li>
          <Link to={HOME}>Help center</Link>
        </li>
        {topic && (
          <li>
            <Link to={topicAt(topic.id)}>{topic.title}</Link>
          </li>
        )}
        <li>
          <Span px="3" textColor="grey" aria-current="page">
            {article.title}
          </Span>
        </li>
      </Breadcrumb>
      <Content>
        <Title as="h2" id="article" tabIndex={-1} textSize="4">
          {article.title}
        </Title>
        {article.body.map(text => (
          <Paragraph key={text}>{text}</Paragraph>
        ))}
        {article.steps && (
          <OrderedList>
            {article.steps.map(step => (
              <ListItem key={step}>{step}</ListItem>
            ))}
          </OrderedList>
        )}
      </Content>
      <Rate
        label="Was this helpful?"
        value={stars}
        onChange={setStars}
        message={stars > 0 ? THANKS[stars - 1] : undefined}
      />
    </Box>
  );
}

/** An article's row in the list. Panel.Block takes an `a`, not the router's Link. */
function ArticleLink({ article }: { article: HelpArticle }) {
  const to = articleAt(article.id);
  const follow = useLinkClickHandler<HTMLAnchorElement>(to);
  return (
    <Panel.Block as="a" href={useHref(to)} onClick={follow}>
      <Panel.Icon name="file-lines" />
      <Span style={{ flex: 1 }}>{article.title}</Span>
      <Icon name="chevron-right" size="small" textColor="grey" />
    </Panel.Block>
  );
}

/** The articles as the search has them: each title, and every word under it. */
const SEARCHED = HELP_ARTICLES.map(article => ({
  value: article.title,
  words: [article.title, ...article.body, ...(article.steps ?? [])].join(' '),
}));

/** The title of what the search shows or picked. */
const titleOf = (item: { value: string } | string | null) =>
  typeof item === 'string' ? item : (item?.value ?? '');

/** How many articles a topic holds, in words. */
function countOf(topic: string) {
  const count = HELP_ARTICLES.filter(article => article.topic === topic).length;
  return `${count} ${count === 1 ? 'article' : 'articles'}`;
}

export function Help() {
  // The topic and the article are in the address, so a link can open the page
  // at one, as the API page's docs button does, and Back and the navbar's
  // link agree with what is shown.
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const open = HELP_ARTICLES.find(each => each.id === params.get('article'));
  const topic =
    HELP_TOPICS.find(each => each.id === params.get('topic'))?.id ?? null;
  const [query, setQuery] = useState('');
  const listed = HELP_ARTICLES.filter(
    article => topic === null || article.topic === topic
  );
  // What was asked for takes the focus: the article's title, or the list's.
  const askedRef = useRef(false);
  const focusAnswers = () => {
    askedRef.current = false;
    document
      .querySelector<HTMLElement>('#article, #read-title')
      ?.focus({ preventScroll: true });
  };
  const shown = open ? articleAt(open.id) : topic ? topicAt(topic) : HOME;
  const shownRef = useRef(shown);
  useEffect(() => {
    if (shownRef.current === shown) return;
    shownRef.current = shown;
    // A link in the list goes with it, and leaves the focus nowhere.
    if (askedRef.current || document.activeElement === document.body)
      focusAnswers();
  }, [shown]);
  /** Opens one from the search or a topic's card, which stay on the page. */
  const show = (at: string) => {
    if (at === shown) {
      document.getElementById('answers')?.scrollIntoView();
      focusAnswers();
      return;
    }
    askedRef.current = true;
    navigate(at);
  };
  return (
    <>
      <PageHead
        icon="life-ring"
        eyebrow="Help center"
        title="How can we help?"
        text="Answers from the Skimstone team, kept up to date."
      >
        <Block mx="auto" textAlign="left" style={{ maxWidth: '32rem' }}>
          <Autocomplete
            label="Search help"
            labelProps={{ className: 'is-sr-only' }}
            data={SEARCHED}
            // What it matches is all an article says; what it shows is the
            // title.
            field="words"
            itemTemplate={item => titleOf(item)}
            value={query}
            onInput={setQuery}
            placeholder="Search help, like “message cap”"
            openOnFocus
            clearable
            empty="Nothing about that yet. Write to support below."
            onSelect={item => {
              const title = titleOf(item);
              setQuery(title);
              const found = HELP_ARTICLES.find(each => each.title === title);
              if (found) show(articleAt(found.id));
            }}
          />
        </Block>
      </PageHead>

      <Band>
        <Grid isFixed fixedCols={1} fixedColsTablet={2} fixedColsDesktop={3}>
          {HELP_TOPICS.map(each => (
            <Cell key={each.id}>
              <Card fullHeight>
                <Card.Content>
                  <Media>
                    <Media.Left>
                      <IconTile name={each.icon} />
                    </Media.Left>
                    <Media.Content>
                      <Title as="h2" textSize="5" mb="1">
                        {each.title}
                      </Title>
                      <Paragraph mb="2">{each.text}</Paragraph>
                      <LinkButton
                        size="small"
                        onClick={() => show(topicAt(each.id))}
                        aria-label={`${each.title}: ${countOf(each.id)}`}
                      >
                        {countOf(each.id)}
                      </LinkButton>
                    </Media.Content>
                  </Media>
                </Card.Content>
              </Card>
            </Cell>
          ))}
        </Grid>
      </Band>

      <Band id="answers" tone="muted">
        <Columns gap="6">
          <Column size="three-fifths">
            {open ? (
              <Article key={open.id} article={open} />
            ) : (
              <Panel aria-labelledby="read-title">
                <Panel.Heading
                  id="read-title"
                  tabIndex={-1}
                  role="heading"
                  aria-level={2}
                >
                  {topic === null
                    ? 'Most read'
                    : HELP_TOPICS.find(each => each.id === topic)?.title}
                </Panel.Heading>
                {listed.map(article => (
                  <ArticleLink key={article.id} article={article} />
                ))}
                {listed.length === 0 && (
                  <Panel.Block>
                    No article here yet. Write to support and we’ll answer.
                  </Panel.Block>
                )}
                {topic !== null && (
                  <Panel.Block>
                    <Button as={Link} to={HOME} isFullwidth>
                      Show the most read
                    </Button>
                  </Panel.Block>
                )}
              </Panel>
            )}
          </Column>
          <Column>
            <Box
              bgColor="primary"
              backgroundColorShade="soft"
              hasShadow={false}
            >
              <IconText
                mb="2"
                iconProps={{
                  name: 'headset',
                  textColor: 'primary',
                  colorShade: 'on-scheme',
                }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                <Strong>Still stuck?</Strong>
              </IconText>
              <Paragraph mb="4">
                A person reads every message and answers within a working day.
              </Paragraph>
              <Button as="a" href={SUPPORT} color="primary">
                <Icon name="envelope" />
                <span>Write to support</span>
              </Button>
              <Paragraph textSize="7" mt="4">
                <Badge dot color="success" /> Everything is running normally
              </Paragraph>
            </Box>
          </Column>
        </Columns>
      </Band>

      {/* On the left, clear of the page viewer's button on the right. A phone
          has no room for it beside the cards, and the box above has the same
          link. */}
      <FloatButtons position="bottom-left">
        <FloatButton
          as="a"
          href={SUPPORT}
          icon="envelope"
          aria-label="Write to support"
          color="primary"
          displayMobile="none"
        />
        <FloatButton.BackToTop visibilityHeight={400} />
      </FloatButtons>
    </>
  );
}
