import { Link, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Content,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Crumbs } from '../composites/Crumbs.tsx';
import { CategoryTag, NewsCard } from '../composites/NewsCard.tsx';
import { NightPanel } from '../composites/NightPanel.tsx';
import { NEWS, articleOf } from '../data/content.ts';
import { fullMonthDay } from '../data/dates.ts';
import { NotFound } from './NotFound.tsx';

export function Article() {
  const article = articleOf(useParams().slug);
  if (!article) return <NotFound what="article" />;
  const more = NEWS.filter(one => one !== article).slice(0, 2);
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="8">
            <article>
              <Crumbs items={[['News', '/news'], [article.category]]} />
              <CategoryTag article={article} />
              <Title as="h1" textSize="2" mt="3">
                {article.title}
              </Title>
              <Flex alignItems="center" gap="3" mb="5">
                <Avatar
                  color="primary"
                  name={article.author.name}
                  size={40}
                  aria-hidden
                />
                <Block mb="0">
                  <Paragraph textWeight="semibold">
                    {article.author.name}
                  </Paragraph>
                  <Paragraph textSize="7" textColor="grey">
                    {article.author.role} · {fullMonthDay(article.date)}
                  </Paragraph>
                </Block>
              </Flex>
              <Block radius="large" overflow="clipped">
                <NightPanel py="6">
                  <Flex justifyContent="center">
                    <Icon
                      name={article.icon}
                      size="large"
                      textSize="3"
                      radius="rounded"
                      bgColor="warning"
                      textColor="warning"
                      colorShade="invert"
                    />
                  </Flex>
                </NightPanel>
              </Block>
              <Content size="medium">
                {article.body.map(text => (
                  <p key={text}>{text}</p>
                ))}
                {article.heading && <h2>{article.heading}</h2>}
                {article.points && (
                  <ul>
                    {article.points.map(point => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
              </Content>
              <Buttons>
                {article.links.map((link, l) => (
                  <Button
                    key={link.label}
                    as={Link}
                    to={link.to}
                    color={l === 0 ? 'primary' : undefined}
                  >
                    <Icon name={link.icon} />
                    <span>{link.label}</span>
                  </Button>
                ))}
              </Buttons>
            </article>
            <Divider />
            <Title as="h2" textSize="4">
              More news
            </Title>
            <Columns>
              {more.map(one => (
                <Column key={one.slug} sizeTablet="half">
                  <NewsCard article={one} />
                </Column>
              ))}
            </Columns>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
