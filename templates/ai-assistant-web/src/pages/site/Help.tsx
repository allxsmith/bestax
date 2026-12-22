import { useState, type MouseEvent } from 'react';
import { useLocation, useSearchParams } from 'react-router';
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

const THANKS = [
  'Sorry about that. We’ll rewrite it.',
  'Thanks. We’ll make it clearer.',
  'Thanks for saying so.',
  'Glad it helped.',
  'Glad it helped.',
];

/** One article, with where it sits and a way to say whether it helped. */
function Article({
  article,
  onTopic,
  onHome,
}: {
  article: HelpArticle;
  onTopic: (id: string) => void;
  onHome: () => void;
}) {
  const [stars, setStars] = useState(0);
  const topic = HELP_TOPICS.find(each => each.id === article.topic);
  return (
    <Box>
      <Breadcrumb aria-label="Where this article sits">
        <li>
          <LinkButton onClick={onHome}>Help center</LinkButton>
        </li>
        {topic && (
          <li>
            <LinkButton onClick={() => onTopic(topic.id)}>
              {topic.title}
            </LinkButton>
          </li>
        )}
        <li>
          <Span px="3" textColor="grey" aria-current="page">
            {article.title}
          </Span>
        </li>
      </Breadcrumb>
      <Content>
        <Title as="h2" id="article" textSize="4">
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
  // The topic is in the address, so a link can open the page at one, as the
  // API page's docs button does, and Back and the navbar's link agree with
  // what is listed.
  const [params, setParams] = useSearchParams();
  const topic =
    HELP_TOPICS.find(each => each.id === params.get('topic'))?.id ?? null;
  const [open, setOpen] = useState<HelpArticle | null>(null);
  const [query, setQuery] = useState('');
  const listed = HELP_ARTICLES.filter(
    article => topic === null || article.topic === topic
  );
  // An article closes when a link is followed, back to this page included.
  const { key } = useLocation();
  const [shownAt, setShownAt] = useState(key);
  if (shownAt !== key) {
    setShownAt(key);
    setOpen(null);
  }
  const read = (article: HelpArticle | null) => {
    setOpen(article);
    if (article) document.getElementById('answers')?.scrollIntoView();
  };
  const browse = (id: string | null) => {
    setOpen(null);
    if (id !== topic)
      setParams(id ? { topic: id } : {}, { preventScrollReset: true });
    document.getElementById('answers')?.scrollIntoView();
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
              read(
                HELP_ARTICLES.find(article => article.title === title) ?? null
              );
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
                        onClick={() => browse(each.id)}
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
              <Article
                key={open.id}
                article={open}
                onTopic={browse}
                onHome={() => browse(null)}
              />
            ) : (
              <Panel aria-labelledby="read-title">
                <Panel.Heading id="read-title" role="heading" aria-level={2}>
                  {topic === null
                    ? 'Most read'
                    : HELP_TOPICS.find(each => each.id === topic)?.title}
                </Panel.Heading>
                {listed.map(article => (
                  <Panel.Block
                    key={article.id}
                    as="a"
                    href="#article"
                    onClick={(event: MouseEvent) => {
                      event.preventDefault();
                      read(article);
                    }}
                  >
                    <Panel.Icon name="file-lines" />
                    <Span style={{ flex: 1 }}>{article.title}</Span>
                    <Icon name="chevron-right" size="small" textColor="grey" />
                  </Panel.Block>
                ))}
                {listed.length === 0 && (
                  <Panel.Block>
                    No article here yet. Write to support and we’ll answer.
                  </Panel.Block>
                )}
                {topic !== null && (
                  <Panel.Block>
                    <Button isFullwidth onClick={() => browse(null)}>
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

      {/* On the left, clear of the page viewer's button on the right. */}
      <FloatButtons position="bottom-left">
        <FloatButton
          as="a"
          href={SUPPORT}
          icon="envelope"
          aria-label="Write to support"
          color="primary"
        />
        <FloatButton.BackToTop visibilityHeight={400} />
      </FloatButtons>
    </>
  );
}
