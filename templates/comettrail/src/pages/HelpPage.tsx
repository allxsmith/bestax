import {
  data,
  Link,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Block,
  Breadcrumb,
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  Span,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { Callout, Feedback } from '../blocks/doc-parts';
import { Band } from '../blocks/marketing-kit';
import { ARTICLES, helpPath } from '../data/help';

const find = (slug?: string) =>
  ARTICLES.find(({ article }) => article.slug === slug);

export function helpLoader({ params }: LoaderFunctionArgs) {
  if (!find(params.slug)) {
    throw data('That help page is not here.', { status: 404 });
  }
  return { slug: params.slug };
}

/** One help page: the answer, its steps, and where to do it. */
export function HelpPage() {
  const { slug } = useLoaderData<typeof helpLoader>();
  const { article, topic } = find(slug)!;
  const others = topic.articles.filter(other => other !== article);
  return (
    <Band>
      <Breadcrumb separator="arrow" size="small" mb="4">
        <li>
          <Link to="/help">Help</Link>
        </li>
        <li>
          <Link to={`/help#${topic.id}`}>{topic.title}</Link>
        </li>
        <li className="is-active">
          <a aria-current="page">{article.title}</a>
        </li>
      </Breadcrumb>
      <Columns isDesktop gap="6">
        <Column sizeDesktop="8">
          <article>
            <Title as="h1" textSize="2" mb="3">
              {article.title}
            </Title>
            <Paragraph textSize="5" mb="5">
              {article.lead}
            </Paragraph>
            <Timeline aria-label="Steps" mb="5">
              {article.steps.map((step, at) => (
                <Timeline.Item
                  key={step}
                  color="primary"
                  icon={<Span textWeight="semibold">{at + 1}</Span>}
                >
                  {step}
                </Timeline.Item>
              ))}
            </Timeline>
            {article.note && (
              <Callout kind="tip" title="Good to know">
                {article.note}
              </Callout>
            )}
            <Button as={Link} to={article.link.to} color="primary" mt="2">
              <Span>{article.link.label}</Span>
              <Icon name="arrow-right" />
            </Button>
          </article>
          <Block mt="6">
            <Feedback
              key={slug}
              question="Did this help?"
              note="This is a demo, so your answer isn't sent."
              thanks="Thanks. Being a demo, it kept no note of that."
            />
          </Block>
        </Column>
        <Column>
          <nav aria-labelledby="more-title">
            <Title as="h2" id="more-title" textSize="6" mb="3">
              More about {topic.title.toLowerCase()}
            </Title>
            <ul>
              {others.map(other => (
                <li key={other.slug}>
                  <Block mb="3">
                    <Link to={helpPath(other)}>{other.title}</Link>
                  </Block>
                </li>
              ))}
              <li>
                <Link to="/help">All help pages</Link>
              </li>
            </ul>
          </nav>
        </Column>
      </Columns>
    </Band>
  );
}
