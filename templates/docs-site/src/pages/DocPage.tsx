import { useLocation } from 'react-router';
import {
  Block,
  Breadcrumb,
  Button,
  Flex,
  Icon,
  Section,
  Span,
  SubTitle,
  Tag,
  Title,
  useAppFrame,
} from '@allxsmith/bestax-bulma';
import { Feedback, PageNav } from '../blocks/doc-parts';
import { pagesAround, trailTo } from '../blocks/docs-sidebar';
import { DocBody } from '../composites/DocBody';
import { Words } from '../composites/Words';
import { useTitle } from '../composites/useTitle';
import { docAt, navFor } from '../content';
import { NotFound } from './NotFound';

/** Where the reader is, which on a narrow window opens the docs' drawer. */
function OpenSidebar({ trail }: { trail: string[] }) {
  const frame = useAppFrame();
  return (
    <Button
      size="small"
      mb="4"
      visibilityDesktop="hidden"
      aria-expanded={frame?.navOpen}
      aria-controls={frame?.navId}
      onClick={() => frame?.setNavOpen(true)}
    >
      <Icon name="bars-staggered" />
      <span>{trail.slice(0, -1).join(' / ')}</span>
    </Button>
  );
}

/** One page of the docs, by its address. */
export function DocPage() {
  const { pathname } = useLocation();
  const doc = docAt(pathname);
  useTitle(doc ? doc.title : 'Page not found');
  if (!doc) return <NotFound />;
  const nav = navFor(pathname);
  const trail = trailTo(nav, pathname);
  const { previous, next } = pagesAround(nav, pathname);
  return (
    <Section px="5" py="5">
      <article className="doc-page">
        <OpenSidebar trail={trail} />
        <Breadcrumb size="small" visibilityTouch="hidden" mb="4">
          {['Docs', ...trail].map((label, at) => (
            <li
              key={label}
              className={at === trail.length ? 'is-active' : undefined}
            >
              <Span
                px="2"
                aria-current={at === trail.length ? 'page' : undefined}
              >
                {label}
              </Span>
            </li>
          ))}
        </Breadcrumb>
        <Flex alignItems="center" flexWrap="wrap" gap="3" mb="4">
          <Title
            as="h1"
            textSize="2"
            textSizeMobile="3"
            fontFamily={doc.code ? 'code' : undefined}
            mb="0"
          >
            {doc.title}
          </Title>
          {doc.tags?.map(tag => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </Flex>
        <SubTitle as="p" textSize="5" mb="4">
          <Words text={doc.summary} />
        </SubTitle>
        <Flex gap="4" flexWrap="wrap" textSize="7" mb="5">
          {doc.minutes && (
            <Span>
              <Icon name="clock" size="small" /> {doc.minutes} min read
            </Span>
          )}
          {doc.updated && (
            <Span>
              <Icon name="calendar-days" size="small" /> Updated {doc.updated}
            </Span>
          )}
        </Flex>
        <DocBody doc={doc} />
        <Block mt="6">
          <Feedback key={doc.to} />
        </Block>
        <PageNav previous={previous} next={next} />
      </article>
    </Section>
  );
}
