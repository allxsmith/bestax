import { Link as RouterLink, useParams } from 'react-router';
import {
  Block,
  Breadcrumb,
  Column,
  Columns,
  Container,
  Flex,
  Section,
  Span,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { DocHeading, Feedback, OnThisPage, PageNav } from '../blocks/doc-parts';
import { ChangeView } from '../composites/ChangeView';
import { KindTags } from '../composites/KindTags';
import { PlanPreview } from '../composites/PlanPreview';
import { useTitle } from '../composites/useTitle';
import {
  KINDS,
  RELEASES,
  longDay,
  pathOf,
  releaseAt,
  type Release,
} from '../content';
import { NotFound } from './NotFound';

const linkTo = (release: Release | undefined) =>
  release && {
    to: pathOf(release.version),
    label: `v${release.version}: ${release.title}`,
  };

/** Everything one release changed, by kind. */
export function ReleasePage() {
  const release = releaseAt(`/releases/${useParams().version}`);
  useTitle(
    release ? `${release.title}, v${release.version}` : 'Page not found'
  );
  if (!release) return <NotFound />;
  const at = RELEASES.indexOf(release);
  const parts = release.changes.map(change => ({
    id: change.kind,
    label: KINDS[change.kind].label,
  }));
  return (
    <Section>
      <Container>
        <Breadcrumb size="small" mb="4">
          <li>
            <RouterLink to="/">Changelog</RouterLink>
          </li>
          <li>
            <Span px="2" aria-current="page">
              v{release.version}
            </Span>
          </li>
        </Breadcrumb>
        <Columns isDesktop gap="6">
          <Column>
            <article className="release-notes">
              <Flex flexWrap="wrap" alignItems="center" gap="3" mb="3">
                <Tag color="primary">v{release.version}</Tag>
                <KindTags release={release} />
                <Span textSize="7">
                  Released{' '}
                  <time dateTime={release.day}>{longDay(release.day)}</time>
                </Span>
              </Flex>
              <Title as="h1" textSize="2" textSizeMobile="3" mb="3">
                {release.title}
              </Title>
              <SubTitle as="p" textSize="5" mb="5">
                {release.summary}
              </SubTitle>
              {release.hasPicture && <PlanPreview />}
              {release.changes.map(change => (
                <section key={change.kind} aria-labelledby={change.kind}>
                  <DocHeading id={change.kind}>
                    {KINDS[change.kind].label}
                  </DocHeading>
                  <ChangeView change={change} />
                </section>
              ))}
              <Block mt="6">
                <Feedback
                  key={release.version}
                  question="Was this update useful?"
                />
              </Block>
              <PageNav
                previous={linkTo(RELEASES[at + 1])}
                next={linkTo(RELEASES[at - 1])}
                previousLabel="Older"
                nextLabel="Newer"
              />
            </article>
          </Column>
          <Column sizeDesktop="3" visibilityTouch="hidden">
            <OnThisPage
              key={release.version}
              title="In this release"
              items={parts}
            />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
