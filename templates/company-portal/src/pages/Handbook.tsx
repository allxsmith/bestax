import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Sign } from '../composites/Sign';
import { focusIfLost } from '../blocks/lost-focus';
import { Face } from '../composites/Face';
import { useBringUp, useTitle } from '../composites/hooks';
import { Card } from '../composites/Parts';
import { countWords } from '../data/clock';
import {
  HANDBOOK,
  pageOf,
  searchHandbook,
  type HandbookPage,
} from '../data/handbook';
import { personOf } from '../data/people';
import { daysOf, sayRead, useStore } from '../data/store';

const FIRST = 'can I carry days over';

export function Handbook() {
  useTitle('Handbook');
  const [params, setParams] = useSearchParams();
  const wanted = pageOf(params.get('page'));
  // It opens on a question, and on a page's own address without one.
  const query = params.get('q') ?? (wanted ? '' : FIRST);
  const found = searchHandbook(query);
  const list = query.trim() ? found : HANDBOOK;
  const page = wanted ?? list[0];
  useBringUp('answer', params.get('page'));
  const boxRef = useRef<HTMLInputElement>(null);
  const ask = (q: string) =>
    setParams({ q }, { replace: true, preventScrollReset: true });

  return (
    <>
      <div className="ask-band">
        <Title as="h1" className="hd is-ask" mb="0">
          How we do things here
        </Title>
        <Paragraph>Ask it like you’d ask Lotte.</Paragraph>
        <div className="ask-box" role="search">
          <Input
            ref={boxRef}
            id="search-box"
            aria-label="Ask the handbook"
            size="medium"
            iconLeftName="magnifying-glass"
            value={query}
            onChange={event => ask(event.target.value)}
          />
          {query && (
            <IconButton
              icon={<Icon name="xmark" />}
              aria-label="Clear the question"
              onClick={() => {
                ask('');
                boxRef.current?.focus();
              }}
            />
          )}
        </div>
      </div>
      <div className="handbook">
        <div>
          <Paragraph className="is-quiet is-small" aria-live="polite">
            {query.trim()
              ? `${list.length === 0 ? 'No page says' : list.length === 1 ? '1 page says' : `${list.length} pages say`} ${list.length === 0 ? 'anything' : 'something'} about that`
              : `All ${HANDBOOK.length} pages`}
          </Paragraph>
          <ul className="page-list">
            {list.map(each => {
              const next = new URLSearchParams({ q: query, page: each.id });
              return (
                <li
                  key={each.id}
                  className={each === page ? 'is-picked' : undefined}
                >
                  <span className="is-quiet is-small">{each.part}</span>
                  <Link
                    to={`/handbook?${next.toString()}`}
                    className="row-link"
                    aria-current={each === page ? 'true' : undefined}
                    preventScrollReset
                  >
                    {each.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        {page ? (
          <PageCard key={page.id} page={page} question={query} />
        ) : (
          <Card>
            <Title as="h2" className="hd is-answer" mb="3">
              Nobody’s written that down yet
            </Title>
            <Paragraph>
              Ask the people team, and Lotte will put the answer here.
            </Paragraph>
            <Button
              as={Link}
              to={`/requests?for=people&what=${encodeURIComponent(query)}`}
              mt="5"
            >
              Ask a person
            </Button>
          </Card>
        )}
      </div>
    </>
  );
}

function PageCard({
  page,
  question,
}: {
  page: HandbookPage;
  question: string;
}) {
  const state = useStore();
  const { left } = daysOf(state.leave);
  const [isGood, setIsGood] = useState(false);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const isRead = state.read.includes(page.id);
  const wasReadRef = useRef(isRead);
  useEffect(() => {
    if (isGood || (isRead && !wasReadRef.current)) focusIfLost(doneRef.current);
  }, [isGood, isRead]);
  const answer = page.answer[1]
    .replace('{left}', String(left))
    .replace('{lost}', countWords(Math.max(0, left - 5)));
  const lotte = personOf('lotte-simmonds')!;
  return (
    <>
      <Card className="handbook-page" id="answer">
        <Paragraph className="is-quiet is-small">{page.part}</Paragraph>
        <Title as="h2" className="hd is-answer" mb="0">
          {page.title}
        </Title>
        <p className="note is-good answer">
          <b>{page.answer[0]}</b> {answer}
        </p>
        <div className="handbook-words">
          {page.body.map(text =>
            text.startsWith('#') ? (
              <Title as="h3" key={text} className="hd is-card" mb="0">
                {text.slice(1)}
              </Title>
            ) : (
              <p key={text}>{text}</p>
            )
          )}
        </div>
        <div className="handbook-foot">
          {page.mustRead ? (
            isRead ? (
              <p ref={doneRef} tabIndex={-1} className="note is-good">
                <b>You’ve read it.</b> That’s one less thing to do.
              </p>
            ) : (
              <>
                <b>Everyone has to read this, by {page.mustRead.due}</b>
                <Button color="primary" onClick={() => sayRead(page.id)}>
                  <Icon name="check" />
                  <Span>I’ve read it</Span>
                </Button>
              </>
            )
          ) : isGood ? (
            <p ref={doneRef} tabIndex={-1}>
              <b>Good.</b> Lotte will be pleased.
            </p>
          ) : (
            <>
              <b>Did that answer it?</b>
              <Buttons mb="0">
                <Button onClick={() => setIsGood(true)}>
                  <Icon name="check" />
                  <Span>Yes</Span>
                </Button>
                <Button
                  as={Link}
                  to={`/requests?for=${page.help}&what=${encodeURIComponent(question || page.title)}`}
                >
                  No, ask a person
                </Button>
              </Buttons>
            </>
          )}
        </div>
      </Card>
      <aside className="handbook-aside" aria-label="About this page">
        <div>
          <p className="is-quiet">Kept by</p>
          <div className="who">
            <Face person={lotte} />
            <div>
              <Link to={`/people?person=${lotte.id}&in=anyone`}>
                {lotte.name}
              </Link>
              <p className="is-quiet is-small">{page.checked}</p>
            </div>
          </div>
        </div>
        {page.changed && (
          <div>
            <p className="is-quiet">What changed</p>
            <p>{page.changed}</p>
          </div>
        )}
        {page.link && (
          <Button as={Link} to={page.link.to} isFullwidth>
            <Sign name={page.link.icon} />
            <Span>{page.link.text}</Span>
          </Button>
        )}
      </aside>
    </>
  );
}
