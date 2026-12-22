import { Fragment } from 'react';
import { useParams } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { Article, AuthorBox, PullQuote } from '../blocks/article';
import { ConsultButton } from '../composites/ConsultButton';
import { Initials } from '../composites/Initials';
import { AreaTag, InsightCard, Writer } from '../composites/InsightCard';
import { Note } from '../composites/Note';
import { TrailBar } from '../composites/PageBand';
import { ArrowLink } from '../composites/Type';
import { INSIGHTS, areaOf, attorneyOf } from '../content';
import { NotFound } from './NotFound';

/** An article, with its contents beside it, its writer under it, and three more. */
export function ArticlePage() {
  const { slug } = useParams();
  const insight = INSIGHTS.find(item => item.slug === slug);
  const writer = insight && attorneyOf(insight.author);
  if (!insight || !writer) return <NotFound />;
  const area = areaOf(insight.area);
  // Articles from the same area first, then the newest of the rest.
  const more = INSIGHTS.filter(item => item !== insight)
    .sort(
      (a, b) =>
        Number(b.area === insight.area) - Number(a.area === insight.area)
    )
    .slice(0, 3);
  return (
    <>
      <TrailBar
        crumbs={[
          { label: 'Insights', to: '/insights' },
          { label: area.short, to: `/insights?area=${area.slug}` },
          { label: insight.title },
        ]}
      />
      <Section>
        <Container>
          <Article
            align="start"
            family="secondary"
            size="medium"
            titleId="article"
            title={insight.title}
            dek={insight.excerpt}
            kicker={<AreaTag area={insight.area} />}
            meta={insight.date}
            aside={
              <>
                <Box hasShadow={false} bgColor="scheme-main-bis" p="5">
                  <Title as="h2" textSize="5" mb="2">
                    Ready to talk?
                  </Title>
                  <Paragraph mb="4">
                    A free first meeting, in person or by video.
                  </Paragraph>
                  <ConsultButton />
                </Box>
                {/* Straight in the column: a wrapper its own height would hold it still. */}
                <TableOfContents
                  key={insight.slug}
                  visibilityTouch="hidden"
                  isSticky
                  items={insight.sections.map(({ id, heading }) => ({
                    id,
                    label: heading,
                  }))}
                />
              </>
            }
            footer={
              <AuthorBox
                name={writer.name}
                avatar={<Initials name={writer.name} size={64} />}
                more={
                  <ArrowLink to={`/attorneys/${writer.slug}`}>
                    {writer.name.split(' ')[0]}’s profile
                  </ArrowLink>
                }
              >
                {writer.title} in our {area.short.toLowerCase()} team, at the{' '}
                {writer.office} office.
              </AuthorBox>
            }
          >
            <Block fontFamily="primary">
              <Writer insight={insight} size={48} />
            </Block>
            <Block fontFamily="primary">
              <Note>
                This article was invented for a template. It isn’t legal advice:
                it’s about working with a lawyer, not about the law.
              </Note>
            </Block>
            {insight.sections.map(section => (
              <Fragment key={section.id}>
                <h2 id={section.id}>{section.heading}</h2>
                {section.text.map(text => (
                  <p key={text}>{text}</p>
                ))}
                {section.list && (
                  <ul>
                    {section.list.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                {section.quote && (
                  <PullQuote cite={writer.name}>“{section.quote}”</PullQuote>
                )}
              </Fragment>
            ))}
          </Article>
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Title as="h2" textSize="3">
            More to read
          </Title>
          <Columns isMultiline>
            {more.map(item => (
              <Column key={item.slug} sizeTablet="half" sizeDesktop="one-third">
                <InsightCard insight={item} />
              </Column>
            ))}
          </Columns>
        </Container>
      </Section>
    </>
  );
}
