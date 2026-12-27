import { Fragment } from 'react';
import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Container,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Article } from '../blocks/article';
import { Sparkline } from '../blocks/chart-panel';
import { LiveToggle, useLive } from '../blocks/live-data';
import { Change, candlesAt, formatPrice, quoteAt } from '../blocks/market-data';
import { Eyebrow } from '../blocks/marketing-kit';
import { NoAdvice } from '../composites/NoAdvice';
import { NoteFigure } from '../composites/NoteFigure';
import { StockName } from '../composites/StockName';
import { notes, noteOf } from '../data/research';
import { stockOf, type Stock } from '../data/stocks';

export function noteLoader({ params }: LoaderFunctionArgs) {
  const note = noteOf(params.slug);
  if (!note) throw data("That note isn't here.", { status: 404 });
  return { slug: note.slug };
}

const MONTH = { count: 22, minutes: 1440 };

export function ResearchNote() {
  const note = noteOf(useLoaderData<typeof noteLoader>().slug)!;
  const stock = stockOf(note.symbol);
  const next = notes()
    .filter(({ slug }) => slug !== note.slug)
    .sort((a, b) => Number(b.kind === note.kind) - Number(a.kind === note.kind))
    .slice(0, 3);
  return (
    <Section>
      <Container>
        <Breadcrumb separator="arrow" size="small" mb="5">
          <li>
            <Link to="/research">Research</Link>
          </li>
          <li className="is-active">
            <a aria-current="page">{note.title}</a>
          </li>
        </Breadcrumb>
        <Article
          align="start"
          titleId="note"
          kicker={<Eyebrow>{note.kind}</Eyebrow>}
          meta={`${note.when} · ${note.minutes} min`}
          title={note.title}
          dek={note.dek}
          aside={
            <>
              {stock && <About stock={stock} />}
              <Box>
                <Title as="h2" textSize="6" mb="3">
                  Read next
                </Title>
                {next.map(({ slug, title }) => (
                  <Block key={slug} mb="3">
                    <Link to={`/research/${slug}`}>{title}</Link>
                  </Block>
                ))}
              </Box>
            </>
          }
        >
          <p>{note.lead}</p>
          {note.chart && (
            <Block my="5">
              <NoteFigure chart={note.chart} />
            </Block>
          )}
          {note.parts.map(({ heading, text }) => (
            <Fragment key={heading}>
              <h2>{heading}</h2>
              {text.map(words => (
                <p key={words}>{words}</p>
              ))}
            </Fragment>
          ))}
          <Block mt="6">
            <NoAdvice />
          </Block>
        </Article>
      </Container>
    </Section>
  );
}

/** The company or fund the note is about, at the clock's price. */
function About({ stock }: { stock: Stock }) {
  const { tick } = useLive();
  const quote = quoteAt(stock, tick);
  const month = candlesAt(stock, tick, MONTH).map(({ close }) => close);
  return (
    <Box>
      <StockName stock={stock} />
      <Title as="p" textSize="4" mt="4" mb="1">
        {`$${formatPrice(stock, quote.price)}`}
      </Title>
      <Block mb="3">
        <Change value={quote.change} suffix="today" />
      </Block>
      <Sparkline
        label={`${stock.name}, the last month`}
        values={month}
        color={month[month.length - 1] >= month[0] ? 'success' : 'danger'}
      />
      <Block my="4">
        <LiveToggle />
      </Block>
      <Button as={Link} to={`/app/stocks/${stock.symbol}`} isFullwidth>
        Open its page
      </Button>
    </Box>
  );
}
