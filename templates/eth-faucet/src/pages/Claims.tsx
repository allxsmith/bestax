import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Input,
  Pagination,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { ClaimTable } from '../composites/ClaimTable.tsx';
import { DaysChart } from '../composites/DaysChart.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { TookChart } from '../composites/TookChart.tsx';
import { useFaucet } from '../faucet.tsx';
import { fittings } from '../fittings';
import type { Claim } from '../fittings/types.ts';
import { number } from '../format.ts';

const PAGE = 12;
const PERIODS = [
  { id: 'today', label: 'Today', days: 1 },
  { id: '7d', label: 'Last 7 days', days: 7 },
  { id: '4w', label: '4 weeks', days: 28 },
];

export function Claims() {
  const { level, activity, claim } = useFaucet();
  const [params, setParams] = useSearchParams();
  const find = params.get('find') ?? '';
  const period =
    PERIODS.find(({ id }) => id === params.get('days')) ?? PERIODS[0];
  const [found, setFound] = useState<{
    claims: Claim[];
    total: number;
    page: number;
  } | null>(null);
  const [isDown, setDown] = useState(false);
  const pages = Math.max(1, Math.ceil((found?.total ?? 0) / PAGE));
  const asked = Math.max(1, Math.floor(Number(params.get('page'))) || 1);
  const page = found ? Math.min(asked, pages) : asked;
  const countRef = useRef<HTMLParagraphElement>(null);
  const state = claim?.state;
  const { days } = period;

  useEffect(() => {
    let isOver = false;
    fittings.payout
      .claims({ find, days, from: (page - 1) * PAGE, count: PAGE })
      .then(next => {
        if (isOver) return;
        setFound({ ...next, page });
        setDown(false);
      })
      .catch(() => !isOver && setDown(true));
    return () => {
      isOver = true;
    };
  }, [find, days, page, activity, state]);

  const set = (next: Record<string, string>, isNew = false) =>
    setParams(
      old => {
        const to = new URLSearchParams(old);
        to.delete('page');
        for (const [name, value] of Object.entries(next))
          if (value) to.set(name, value);
          else to.delete(name);
        return to;
      },
      // At once, or the search box would lose its caret.
      { replace: !isNew, preventScrollReset: true, flushSync: true }
    );

  const month = activity?.days.reduce((sum, one) => sum + one.claims, 0);
  // The page the rows are from, which the one asked for replaces once it's read.
  const first = ((found?.page ?? 1) - 1) * PAGE + 1;
  const shown = found
    ? found.total === 0
      ? 'No claims'
      : `${number(first)} to ${number(first + found.claims.length - 1)} of ${number(found.total)}`
    : ' ';
  return (
    <Container className="well">
      <PageHead title="Claims">
        {activity && month
          ? `${number(activity.claimsToday)} today and ${number(month)} in the last four weeks. Everything here is public on the test network.`
          : 'Everything here is public on the test network.'}
      </PageHead>
      {level && activity && (
        <Columns isDesktop className="pair">
          <Column sizeDesktop={8}>
            <DaysChart level={level} activity={activity} />
          </Column>
          <Column sizeDesktop={4}>
            <TookChart activity={activity} />
          </Column>
        </Columns>
      )}
      <section className="part is-near">
        <Title as="h2" className="is-sr-only">
          Every claim
        </Title>
        <div className="filters">
          <Input
            type="search"
            aria-label="Find an address or a claim number"
            placeholder="Address or claim number"
            iconLeftName="magnifying-glass"
            value={find}
            onChange={event => set({ find: event.target.value })}
            fieldClassName="filters-find"
          />
          <SegmentedControl
            aria-label="Period"
            value={period.id}
            onChange={id => set({ days: id === 'today' ? '' : id })}
          >
            {PERIODS.map(({ id, label }) => (
              <SegmentedControl.Segment key={id} value={id}>
                {label}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
          <p
            ref={countRef}
            tabIndex={-1}
            role="status"
            className="filters-count is-quiet"
          >
            {shown}
          </p>
        </div>
        {isDown ? (
          <Paragraph>
            The list of claims isn’t answering. Try again soon.
          </Paragraph>
        ) : (
          <ClaimTable
            claims={found?.claims ?? []}
            caption="Claims, newest first"
            empty={
              found && (
                <div className="nothing">
                  <Paragraph>No claim matches that.</Paragraph>
                  <Button
                    onClick={() => {
                      set({ find: '', days: '4w' });
                      countRef.current?.focus();
                    }}
                  >
                    Show all four weeks
                  </Button>
                </div>
              )
            }
          />
        )}
        {pages > 1 && (
          <Pagination
            mt="5"
            total={pages}
            current={page}
            siblingCount={1}
            onPageChange={next => {
              set({ page: next > 1 ? String(next) : '' }, true);
              countRef.current?.focus({ preventScroll: true });
              countRef.current?.scrollIntoView({ block: 'center' });
            }}
          />
        )}
      </section>
    </Container>
  );
}
